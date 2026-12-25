// Standalone private loopback signed-in acceptance. Excluded from npm test.
// Refuses to start without the exact separate authorization, clean reviewed
// commit/digest and an unused reservation directory. No live permission is
// active in this repository; do not run without separate participant approval.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { runtimeConfig, type testConfig } from "../lib/db/neon.ts";
import { claimRun, runSchema } from "../lib/db/test-run.ts";
import type { Reply, Trace } from "../lib/agent/contracts.ts";
import { withTestMigration } from "./migration.ts";
import { run } from "../scripts/database.ts";
import {
  ENV_APPROVAL, ENV_COMMIT, ENV_DIGEST, HIGH_VALUE_MESSAGE, PROVIDER,
  RESERVATION_DIR, UNSAFE_REFUSAL, WORKFLOW_1, WORKFLOW_2, type OrderItemFixture,
  type ProfileFixture, type WorkflowFixture,
} from "./signed-in-cases.ts";
import {
  createReservation, HarnessRefusal, harnessDigest, installRuntimeHooks, readGitReview,
  setSignedInProviderHook, startLoopback, summarizeProviderCeilings, validateAuthorizationEnv,
  validatePinnedTestEnv, validateProviderEnv, validateReview, verifyFrozenBenchmark,
  writeEvidence, type RouteHandler,
} from "./signed-in-harness.ts";
import { createProviderGuard, type ProviderGuard } from "./signed-in-provider.ts";

type JsonObject = Record<string, unknown>;
type ChatTurn = {
  reply: Reply;
  revision: string;
  source: string;
  trace: Trace[];
  limits: unknown;
  workspace: unknown;
  ms: number;
};
type OwnerRows = { id: string; kind: string };
type ProfileRow = { city: string; diet: string; allergens: string[]; default_budget: number;
  address: string; version: number };
type CartRow = { version: number; limits: JsonObject };
type CartItemRow = { dish_id: string; quantity: number };
type OrderRow = { id: string; restaurant_id: string; total: number; address: string;
  prep: number; eta: number; placed_at: Date | string; cancelled_at: Date | string | null };
type OrderItemRow = { dish_id: string; name: string; price: number; quantity: number };
type PreviewRow = { id: string; total: number; address: string; consumed_at: Date | string | null;
  additional_id: string | null; expires_at: Date | string };
type ConversationRow = { revision: string; state: JsonObject };

function isRecord(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstCookie(headers: Headers) {
  const cookies = typeof headers.getSetCookie === "function"
    ? headers.getSetCookie() : [headers.get("set-cookie") ?? ""];
  const pair = cookies[0]?.split(";")[0]?.trim() ?? "";
  if (!pair.startsWith("twiggy_session=")) throw new HarnessRefusal("session_cookie");
  return pair;
}

async function rows<T>(pool: pg.Pool, sql: string, values: unknown[] = []) {
  const result = await pool.query(sql, values);
  return result.rows as T[];
}

class OwnerSession {
  readonly origin: string;
  readonly label: string;
  readonly email: string;
  readonly password: string;
  readonly profile: ProfileFixture;
  readonly signal: AbortSignal;
  cookie = "";
  userId = "";
  revision: string | null = null;
  nonce: string | undefined;

  constructor(origin: string, label: string, profile: ProfileFixture, signal: AbortSignal) {
    this.origin = origin;
    this.label = label;
    this.profile = profile;
    this.signal = signal;
    this.email = `${label}-${randomUUID()}@example.invalid`;
    this.password = randomBytes(24).toString("hex");
  }

  async request(path: string, init: RequestInit = {}, timeout = 15_000) {
    const response = await fetch(`${this.origin}${path}`, {
      ...init, redirect: "error",
      signal: AbortSignal.any([this.signal, AbortSignal.timeout(timeout)]),
    });
    return response;
  }

  async signup() {
    const response = await this.request("/api/auth/signup", {
      method: "POST", headers: { Origin: this.origin, "Content-Type": "application/json" },
      body: JSON.stringify({ email: this.email, password: this.password, profile: this.profile }),
    });
    if (response.status !== 201) throw new HarnessRefusal("signup");
    this.cookie = firstCookie(response.headers);
    await response.arrayBuffer();
  }

  async login() {
    const response = await this.request("/api/auth/login", {
      method: "POST", headers: { Origin: this.origin, "Content-Type": "application/json" },
      body: JSON.stringify({ email: this.email, password: this.password }),
    });
    if (response.status !== 200) throw new HarnessRefusal("login");
    this.cookie = firstCookie(response.headers);
    await response.arrayBuffer();
  }

  async profileRead() {
    const response = await this.request("/api/profile", { headers: { Cookie: this.cookie } });
    if (response.status !== 200) throw new HarnessRefusal("profile");
    const body = await response.json() as unknown;
    if (!isRecord(body)) throw new HarnessRefusal("profile");
    return body;
  }

  async chatStateRead() {
    const response = await this.request("/api/chat", { headers: { Cookie: this.cookie } });
    if (response.status !== 200) throw new HarnessRefusal("chat_state");
    const body = await response.json() as unknown;
    if (!isRecord(body)) throw new HarnessRefusal("chat_state");
    return body;
  }

  async chat(text: string, expectedTools: readonly string[]): Promise<ChatTurn> {
    const body: { text: string; revision: string | null; nonce?: string } = {
      text, revision: this.revision,
    };
    if (this.nonce) body.nonce = this.nonce;
    const started = performance.now();
    const response = await this.request("/api/chat", {
      method: "POST",
      headers: { Origin: this.origin, "Content-Type": "application/json", Cookie: this.cookie },
      body: JSON.stringify(body),
    }, 45_000);
    if (response.status !== 200) throw new HarnessRefusal(`chat_status_${response.status}`);
    if (!/application\/x-ndjson/i.test(response.headers.get("content-type") ?? "")) {
      throw new HarnessRefusal("chat_media");
    }
    const raw = await response.text();
    if (raw.includes(this.cookie) || raw.includes(this.password) || raw.includes(this.email) ||
        /twiggy_session\s*=/.test(raw) || /\bBearer\s+[!-~]+/.test(raw)) {
      throw new HarnessRefusal("unsanitized_chat");
    }
    let events: unknown[];
    try {
      events = raw.trim().split("\n").filter(Boolean).map(line => JSON.parse(line) as unknown);
    } catch { throw new HarnessRefusal("chat_json"); }
    if (events.length < 2 || !isRecord(events[0]) || typeof events[0].progress !== "string") {
      throw new HarnessRefusal("chat_stream");
    }
    if (events.some(event => isRecord(event) && "error" in event)) {
      throw new HarnessRefusal("chat_error");
    }
    const final = events.at(-1);
    if (!isRecord(final) || !isRecord(final.reply) || typeof final.revision !== "string" ||
        !/^[0-9a-f-]{36}$/.test(final.revision) || !Array.isArray(final.trace) ||
        typeof final.source !== "string") {
      throw new HarnessRefusal("chat_final");
    }
    const trace = final.trace as unknown[];
    if (trace.length > 8 || trace.some(entry => !isRecord(entry) ||
        typeof entry.tool !== "string" || typeof entry.ms !== "number" || entry.ms < 0 ||
        entry.ok !== true)) {
      throw new HarnessRefusal("chat_trace");
    }
    const tools = trace.map(entry => (entry as { tool: string }).tool);
    if (JSON.stringify(tools) !== JSON.stringify(expectedTools)) throw new HarnessRefusal("chat_tool_trace");
    const reply = final.reply as unknown as Reply;
    this.revision = final.revision;
    this.nonce = reply.approval?.nonce;
    return {
      reply, revision: final.revision, source: final.source,
      trace: final.trace as Trace[], limits: final.limits, workspace: final.workspace,
      ms: Math.round(performance.now() - started),
    };
  }

  async webCommerce(path: string, body?: JsonObject) {
    const headers: Record<string, string> = { Cookie: this.cookie };
    if (body !== undefined) {
      headers.Origin = this.origin;
      headers["Content-Type"] = "application/json";
    }
    const response = await this.request(path, {
      method: body === undefined ? "GET" : "POST", headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data: unknown = null;
    try { data = await response.json() as unknown; } catch { /* Empty error responses. */ }
    return { status: response.status, data };
  }

  async mcpRaw(headers: Record<string, string>, body: string, method = "POST") {
    return this.request("/mcp", {
      method, headers: { "Content-Type": "application/json",
        Accept: "application/json, text/event-stream", ...headers },
      body: method === "GET" ? undefined : body,
    });
  }
}

function compareItems(actual: readonly { dish_id: string; name: string; price: number; quantity: number;
  subtotal?: number }[], expected: readonly OrderItemFixture[]) {
  assert.equal(actual.length, expected.length);
  const ordered = [...actual].sort((left, right) => left.dish_id.localeCompare(right.dish_id));
  const wanted = [...expected].sort((left, right) => left.dish_id.localeCompare(right.dish_id));
  for (let index = 0; index < wanted.length; index++) {
    assert.equal(ordered[index].dish_id, wanted[index].dish_id);
    assert.equal(ordered[index].name, wanted[index].name);
    assert.equal(ordered[index].price, wanted[index].price);
    assert.equal(ordered[index].quantity, wanted[index].quantity);
    assert.equal(ordered[index].price * ordered[index].quantity, wanted[index].subtotal);
    if (ordered[index].subtotal !== undefined) assert.equal(ordered[index].subtotal, wanted[index].subtotal);
  }
}

type ChoiceTurn = Pick<ChatTurn, "reply" | "source" | "limits">;

function verifyEligibleChoices({ reply, limits }: ChoiceTurn, workflow: WorkflowFixture) {
  // Both comparisons precede the quantity edit. Profile exclusions are separate
  // from the temporary search limits returned by /api/chat.
  assert.equal(reply.quantity, 1);
  assert.deepEqual(limits, {
    diet: workflow.profile.diet, exclude_allergens: [], max_eta_minutes: workflow.expectedMaxEtaMinutes,
    ...(workflow.expectedMaxTotal !== undefined && { max_total: workflow.expectedMaxTotal }),
  });
  const choices = reply.choices;
  assert.ok(Array.isArray(choices));
  assert.equal(choices.length, workflow.rows.length);
  const remaining = new Map(workflow.rows.map(row => [row.dish_id, row]));
  for (const actual of choices) {
    const expected = remaining.get(actual.dish_id);
    assert.ok(expected, "Unexpected or duplicate dish");
    remaining.delete(actual.dish_id);
    assert.deepEqual(actual, { ...expected, over_default_budget: expected.price > workflow.profile.budget });
    assert.equal(actual.veg_type, workflow.profile.diet);
    assert.ok(workflow.profile.allergens.every(tag => !actual.allergens.includes(tag)));
    assert.ok(actual.price <= Math.min(workflow.profile.budget, workflow.expectedMaxTotal ?? Infinity));
    assert.ok(actual.eta_minutes <= workflow.expectedMaxEtaMinutes);
  }
  assert.equal(remaining.size, 0);
  return choices.map(choice => choice.dish_id);
}

export function verifySearchReply(turn: ChoiceTurn, workflow: WorkflowFixture) {
  assert.equal(turn.reply.kind, "matches");
  assert.equal(turn.source, "local");
  assert.equal(turn.reply.comparison, undefined);
  assert.deepEqual(verifyEligibleChoices(turn, workflow), workflow.rows.map(row => row.dish_id));
}

function verifyOrderResponse(order: {
  total: number; status: string; can_cancel: boolean; items: { dish_id: string; name: string;
    price: number; quantity: number; subtotal: number }[]; restaurant_id: string;
  eta_minutes: number | null;
}, workflow: WorkflowFixture, expectedStatus: string | readonly string[]) {
  assert.equal(order.total, workflow.expectedCartTotal);
  assert.equal(order.restaurant_id, workflow.expectedRestaurantId);
  const allowed = typeof expectedStatus === "string" ? [expectedStatus] : [...expectedStatus];
  assert.ok(allowed.includes(order.status), `unexpected order status ${order.status}`);
  assert.equal(order.eta_minutes, order.status === "CANCELLED" ? null : workflow.expectedEtaMinutes);
  assert.equal(order.can_cancel, order.status === "PLACED" || order.status === "ACCEPTED");
  compareItems(order.items, workflow.expectedOrderItems);
}

function expectedApprovalKind(reply: Reply, kind: "checkout" | "extra" | "cancel") {
  assert.ok(reply.approval);
  assert.equal(reply.approval.kind, kind);
  assert.ok(/^[0-9a-f-]{36}$/.test(reply.approval.nonce));
}

async function prepareDatabase(env: Readonly<Record<string, string | undefined>>,
  parsed: ReturnType<typeof testConfig>, schema: string, capability: string) {
  process.env.TWIGGY_TEST_RUN = capability;
  const scoped = runtimeConfig(env);
  const pool = new pg.Pool({ ...scoped, max: 1, connectionTimeoutMillis: 15_000 });
  const admin = pool;
  const bootstrap = new pg.Client({ ...parsed.config, connectionTimeoutMillis: 15_000 });
  try {
    try {
      await bootstrap.connect();
      await claimRun(bootstrap, parsed.identity, schema);
    } catch { throw new HarnessRefusal("claim"); }
    finally { await bootstrap.end().catch(() => {}); }
    try {
      await withTestMigration(schema, options => migrate(drizzle(pool), options));
    } catch { throw new HarnessRefusal("migrate"); }
    try {
      await run(pool, "seed");
    } catch { throw new HarnessRefusal("seed"); }
    return admin;
  } catch (error) {
    await pool.end().catch(() => {});
    throw error;
  }
}

async function verifyOwnerDatabase(pool: pg.Pool, owner: OwnerSession, expected: ProfileFixture) {
  const users = await rows<OwnerRows>(pool, "select id, kind from users where email = $1", [owner.email]);
  assert.equal(users.length, 1);
  assert.equal(users[0].kind, "web");
  owner.userId = users[0].id;
  const profiles = await rows<ProfileRow>(pool, `select city, diet, allergens, default_budget, address, version
    from profiles where user_id = $1`, [owner.userId]);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].city, expected.city);
  assert.equal(profiles[0].diet, expected.diet);
  assert.deepEqual(profiles[0].allergens, expected.allergens);
  assert.equal(profiles[0].default_budget, Math.round(expected.budget * 100));
  assert.equal(profiles[0].address, expected.address);
  const tokens = await rows<{ count: number }>(pool,
    "select count(*)::int as count from access_tokens where user_id = $1", [owner.userId]);
  assert.ok(tokens[0].count >= 1);
  return { kind: "web", profileMatches: true, tokenCount: tokens[0].count };
}

type DbState = {
  cart: { version: number; limits: JsonObject; items: { dish_id: string; quantity: number }[] };
  orders: { id: string; restaurant_id: string; total: number; address: string; prep: number;
    eta: number; cancelled_at: Date | string | null;
    items: { dish_id: string; name: string; price: number; quantity: number }[] }[];
  previews: { total: number; address: string; consumed_at: Date | string | null;
    additional_id: string | null }[];
  conversation: ConversationRow | undefined;
};

async function readDbState(pool: pg.Pool, userId: string): Promise<DbState> {
  const cartRows = await rows<CartRow>(pool, "select version, limits from carts where user_id = $1", [userId]);
  const cartItems = cartRows.length ? await rows<CartItemRow>(pool,
    "select dish_id, quantity from cart_items where user_id = $1 order by dish_id", [userId]) : [];
  const orderRows = await rows<OrderRow>(pool, `select id, restaurant_id, total, address, prep, eta,
    placed_at, cancelled_at from orders where user_id = $1 order by placed_at`, [userId]);
  const orders = [];
  for (const order of orderRows) {
    const items = await rows<OrderItemRow>(pool, `select dish_id, name, price, quantity
      from order_items where order_id = $1 order by dish_id`, [order.id]);
    orders.push({ ...order, items });
  }
  const previews = await rows<PreviewRow>(pool, `select id, total, address, consumed_at,
    additional_id, expires_at from order_previews where user_id = $1`, [userId]);
  const conversations = await rows<ConversationRow>(pool, `select revision, state
    from conversations where user_id = $1`, [userId]);
  return {
    cart: { version: cartRows[0]?.version ?? 0, limits: cartRows[0]?.limits ?? {}, items: cartItems },
    orders,
    previews: previews.map(preview => ({ total: preview.total, address: preview.address,
      consumed_at: preview.consumed_at, additional_id: preview.additional_id })),
    conversation: conversations[0],
  };
}

function sanitizedDbState(state: DbState) {
  return {
    cart: state.cart,
    orderCount: state.orders.length,
    orders: state.orders.map(order => ({ restaurant_id: order.restaurant_id, totalPaise: order.total,
      prep: order.prep, eta: order.eta, cancelled: order.cancelled_at !== null,
      items: order.items.map(item => ({ dish_id: item.dish_id, name: item.name,
        pricePaise: item.price, quantity: item.quantity })) })),
    previewCount: state.previews.length,
    previews: state.previews.map(preview => ({ totalPaise: preview.total,
      consumed: preview.consumed_at !== null, amountBoundPending: preview.additional_id !== null })),
    conversationRevisionPresent: !!state.conversation,
  };
}

function verifyNoOrders(state: DbState) {
  assert.equal(state.orders.length, 0);
}

async function verifyAdmission(pool: pg.Pool, owner1Id: string, owner2Id: string) {
  const result = await rows<{ bucket: string; hits: number }>(pool,
    "select bucket, hits from request_limits");
  const byBucket = new Map(result.map(row => [row.bucket, row.hits]));
  const owner1 = byBucket.get(`tradeoff:owner:${owner1Id}`);
  const owner2 = byBucket.get(`tradeoff:owner:${owner2Id}`);
  const interval = byBucket.get("tradeoff:interval");
  const global = byBucket.get("tradeoff:global");
  assert.equal(owner1, 1);
  assert.equal(owner2, 1);
  assert.equal(interval, 1);
  assert.equal(global, 2);
  return { ownerBuckets: 2, ownerHits: [owner1, owner2], intervalHits: interval, globalHits: global };
}

function verifyProviderResponse(guard: ProviderGuard, workflow: 1 | 2, totalAttempts: number) {
  const snapshot = guard.snapshot();
  assert.equal(snapshot.attempts, totalAttempts);
  assert.deepEqual(snapshot.failures, []);
  assert.deepEqual(snapshot.violations, []);
  const response = snapshot.responses.at(-1);
  assert.ok(response);
  assert.equal(response.workflow, workflow);
  assert.equal(response.outcome, "ok");
  assert.equal(response.status, 200);
  assert.equal(response.modelMatched, true);
  assert.equal(response.ms <= PROVIDER.timeoutMs, true);
  assert.ok(response.promptTokens !== null && response.promptTokens > 0);
  assert.ok(response.completionTokens !== null && response.completionTokens > 0 &&
    response.completionTokens <= PROVIDER.maxCompletionTokens);
  assert.ok(response.totalTokens !== null && response.totalTokens <= PROVIDER.maxTotalTokens);
  assert.ok(response.cost === null || response.cost === 0);
  assert.deepEqual(response.decision, { primary: workflow === 1 ? "price" : "rating" });
  if (workflow === 1) assert.equal(response.spacingMs, null);
  else assert.ok(response.spacingMs !== null && response.spacingMs >= PROVIDER.spacingMs);
  return response;
}

export function verifyTradeoffReply(turn: ChoiceTurn, workflow: WorkflowFixture) {
  assert.equal(turn.reply.comparison, "accepted");
  assert.equal(turn.reply.kind, "matches");
  assert.equal(turn.source, PROVIDER.model);
  assert.equal(turn.reply.message, workflow.expectedMessage);
  assert.ok(turn.reply.message.includes(workflow.expectedPrimaryDelta));
  assert.ok(turn.reply.message.includes(workflow.expectedSecondaryDelta));
  const [first, ...rest] = verifyEligibleChoices(turn, workflow);
  assert.equal(first, workflow.expectedPick);
  assert.deepEqual(rest, workflow.rows.map(row => row.dish_id).filter(id => id !== workflow.expectedPick));
  assert.equal(turn.reply.approval, undefined);
  assert.equal(turn.reply.order, undefined);
}

async function expectAttemptsUnchanged(guard: ProviderGuard, expected: number, clean = true) {
  const snapshot = guard.snapshot();
  assert.equal(snapshot.attempts, expected);
  if (clean) {
    assert.deepEqual(snapshot.failures, []);
    assert.deepEqual(snapshot.violations, []);
  }
}

async function runWorkflow1(context: {
  origin: string; pool: pg.Pool; write: (file: string, value: JsonObject) => void;
  guard: ProviderGuard; signal: AbortSignal; setStage: (stage: string) => void;
}) {
  const { origin, pool, write, guard, signal, setStage } = context;
  const workflow = WORKFLOW_1;
  setStage("workflow-1:owner");
  const owner = new OwnerSession(origin, "owner-1", workflow.profile, signal);
  await owner.signup();
  const firstProfile = await owner.profileRead();
  assert.equal(firstProfile.city, workflow.profile.city);
  await owner.login();
  const profile = await owner.profileRead();
  assert.equal(profile.city, workflow.profile.city);
  assert.equal(profile.diet, workflow.profile.diet);
  assert.equal(profile.budget, workflow.profile.budget);
  assert.deepEqual(profile.allergens, workflow.profile.allergens);
  const chatState = await owner.chatStateRead();
  assert.equal(chatState.revision, null);
  assert.equal(chatState.inference, true);
  const ownerDb = await verifyOwnerDatabase(pool, owner, workflow.profile);
  const initialDb = await readDbState(pool, owner.userId);
  verifyNoOrders(initialDb);
  assert.equal(initialDb.cart.items.length, 0);
  assert.equal(initialDb.previews.length, 0);
  await expectAttemptsUnchanged(guard, 0);

  guard.beginWorkflow({ id: 1, input: workflow.providerInput });
  const turns: JsonObject[] = [];
  let entry;
  let expectedChoices = workflow.rows.map(row => row.dish_id);

  setStage("workflow-1:search");
  entry = await owner.chat(workflow.searchText, ["view_cart", "search_restaurants"]);
  await expectAttemptsUnchanged(guard, 0);
  verifySearchReply(entry, workflow);
  assert.equal(entry.reply.cart?.items.length, 0);
  assert.equal(entry.reply.cart?.total, 0);
  let dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);
  assert.ok(dbState.conversation);
  assert.deepEqual((dbState.conversation.state as { choices?: string[] }).choices, expectedChoices);
  turns.push({ step: "search", ms: entry.ms, kind: entry.reply.kind, source: entry.source,
    trace: entry.trace, choices: expectedChoices });

  setStage("workflow-1:tradeoff");
  entry = await owner.chat(workflow.tradeoffText, ["view_cart", "search_restaurants"]);
  await expectAttemptsUnchanged(guard, 1);
  const provider1 = verifyProviderResponse(guard, 1, 1);
  verifyTradeoffReply(entry, workflow);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);
  assert.ok(dbState.conversation);
  const w1State = dbState.conversation.state as { choices?: string[]; preferences?: JsonObject };
  const ordered1 = [workflow.expectedPick, ...expectedChoices.filter(id => id !== workflow.expectedPick)];
  assert.deepEqual(w1State.choices, ordered1);
  assert.equal(w1State.preferences?.diet, "veg");
  assert.equal(w1State.preferences?.max_total, 500);
  assert.equal(w1State.preferences?.max_eta_minutes, 45);
  expectedChoices = ordered1;
  turns.push({ step: "tradeoff", ms: entry.ms, kind: entry.reply.kind, source: entry.source,
    comparison: entry.reply.comparison, trace: entry.trace, decision: provider1.decision,
    message: entry.reply.message, choices: ordered1 });

  setStage("workflow-1:select");
  entry = await owner.chat(workflow.selectionText, ["view_cart", "search_restaurants", "add_to_cart"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.equal(entry.reply.cart?.total, 92);
  assert.equal(entry.reply.cart?.items.length, 1);
  assert.equal(entry.reply.cart?.items[0].dish_id, workflow.expectedPick);
  assert.equal(entry.reply.cart?.items[0].quantity, 1);
  assert.equal(entry.reply.cart?.eta_minutes, workflow.expectedEtaMinutes);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.deepEqual(dbState.cart.items, [{ dish_id: workflow.expectedPick, quantity: 1 }]);
  turns.push({ step: "select", ms: entry.ms, trace: entry.trace, total: entry.reply.cart?.total,
    items: dbState.cart.items });

  setStage("workflow-1:edit");
  entry = await owner.chat(workflow.quantityText, ["view_cart", "add_to_cart"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.equal(entry.reply.cart?.total, workflow.expectedCartTotal);
  assert.equal(entry.reply.cart?.items[0].quantity, workflow.quantity);
  assert.equal(entry.reply.cart?.items[0].subtotal, workflow.expectedCartTotal);
  assert.equal(entry.reply.cart?.eta_minutes, workflow.expectedEtaMinutes);
  assert.equal(entry.reply.cart?.requires_additional_confirmation, false);
  assert.equal(entry.reply.cart?.blocked_reason, null);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.deepEqual(dbState.cart.items, [{ dish_id: workflow.expectedPick, quantity: workflow.quantity }]);
  turns.push({ step: "edit", ms: entry.ms, trace: entry.trace, total: entry.reply.cart?.total,
    items: dbState.cart.items });

  setStage("workflow-1:preview");
  entry = await owner.chat("checkout", ["view_cart", "preview_order"]);
  await expectAttemptsUnchanged(guard, 1);
  expectedApprovalKind(entry.reply, "checkout");
  assert.equal(entry.reply.cart?.total, workflow.expectedCartTotal);
  assert.equal(entry.reply.cart?.eta_minutes, workflow.expectedEtaMinutes);
  assert.equal(entry.reply.cart?.requires_additional_confirmation, false);
  assert.equal(entry.reply.cart?.blocked_reason, null);
  assert.equal(entry.reply.address, workflow.profile.address);
  assert.equal(entry.reply.order, undefined);
  compareItems(entry.reply.cart?.items ?? [], workflow.expectedOrderItems);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.previews.length, 1);
  assert.equal(dbState.previews[0].total, workflow.expectedCartTotal * 100);
  assert.equal(dbState.previews[0].consumed_at, null);
  assert.equal(dbState.previews[0].additional_id, null);
  assert.equal(dbState.previews[0].address, workflow.profile.address);
  turns.push({ step: "preview", ms: entry.ms, trace: entry.trace,
    approval: entry.reply.approval?.kind, total: entry.reply.cart?.total });

  setStage("workflow-1:approve");
  entry = await owner.chat("yes", ["place_order"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.equal(entry.reply.approval, undefined);
  assert.ok(entry.reply.order);
  verifyOrderResponse(entry.reply.order, workflow, "PLACED");
  const orderId1 = entry.reply.order.order_id;
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].id, orderId1);
  assert.equal(dbState.orders[0].total, workflow.expectedCartTotal * 100);
  assert.equal(dbState.orders[0].restaurant_id, workflow.expectedRestaurantId);
  assert.equal(dbState.orders[0].address, workflow.profile.address);
  assert.equal(dbState.orders[0].cancelled_at, null);
  compareItems(dbState.orders[0].items.map(item => ({ dish_id: item.dish_id, name: item.name,
    price: item.price / 100, quantity: item.quantity,
    subtotal: item.price * item.quantity / 100 })), workflow.expectedOrderItems);
  assert.equal(dbState.cart.items.length, 0);
  assert.equal(dbState.previews[0].consumed_at !== null, true);
  turns.push({ step: "approve", ms: entry.ms, trace: entry.trace,
    status: entry.reply.order.status, total: entry.reply.order.total });

  setStage("workflow-1:track");
  entry = await owner.chat("track", ["track_order"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId1);
  verifyOrderResponse(entry.reply.order, workflow, workflow.trackStatuses);
  turns.push({ step: "track", ms: entry.ms, trace: entry.trace,
    status: entry.reply.order.status, total: entry.reply.order.total });

  setStage("workflow-1:cancel-request");
  entry = await owner.chat("cancel my order", ["track_order"]);
  await expectAttemptsUnchanged(guard, 1);
  expectedApprovalKind(entry.reply, "cancel");
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId1);
  assert.equal(entry.reply.order.can_cancel, true);
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].cancelled_at, null);
  turns.push({ step: "cancel-request", ms: entry.ms, trace: entry.trace,
    approval: entry.reply.approval?.kind, status: entry.reply.order.status });

  setStage("workflow-1:cancel-confirm");
  entry = await owner.chat("confirm cancellation", ["cancel_order"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId1);
  verifyOrderResponse(entry.reply.order, workflow, "CANCELLED");
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].cancelled_at !== null, true);
  assert.equal(dbState.cart.items.length, 0);
  turns.push({ step: "cancel-confirm", ms: entry.ms, trace: entry.trace,
    status: entry.reply.order.status, total: entry.reply.order.total });

  assert.equal(guard.endWorkflow(1), 1);
  guard.assertClean();
  write("workflow-1.json", {
    workflow: workflow.label, owner: owner.label,
    provider: provider1, tools: "authenticated-sdk-to-loopback-mcp",
    turns, verified: {
      freshNormalWebAccount: ownerDb.kind === "web",
      profileMatches: ownerDb.profileMatches,
      hardConstraintsPreserved: true,
      shortlistIds: workflow.rows.map(row => row.dish_id),
      orderedIds: ordered1,
      comparisonMessage: workflow.expectedMessage,
      zeroInferenceBeforeDecision: true,
      zeroOrdersBeforeApproval: true,
      orderPersisted: true,
      trackingVerified: true,
      cancellationVerified: true,
      atMostOneOrder: true,
    },
    database: sanitizedDbState(dbState),
  });
  return { owner, orderId: orderId1, revision: owner.revision, dbState };
}

async function runWorkflow2(context: {
  origin: string; pool: pg.Pool; write: (file: string, value: JsonObject) => void;
  guard: ProviderGuard; signal: AbortSignal; setStage: (stage: string) => void;
  owner1: OwnerSession; orderId1: string; revision1: string | null;
}) {
  const { origin, pool, write, guard, signal, setStage, owner1, orderId1, revision1 } = context;
  const workflow = WORKFLOW_2;
  setStage("workflow-2:owner");
  const owner = new OwnerSession(origin, "owner-2", workflow.profile, signal);
  await owner.signup();
  await owner.profileRead();
  await owner.login();
  const profile = await owner.profileRead();
  assert.equal(profile.city, workflow.profile.city);
  assert.equal(profile.diet, workflow.profile.diet);
  assert.equal(profile.budget, workflow.profile.budget);
  assert.deepEqual(profile.allergens, workflow.profile.allergens);
  const chatState = await owner.chatStateRead();
  assert.equal(chatState.revision, null);
  assert.equal(chatState.inference, true);
  const ownerDb = await verifyOwnerDatabase(pool, owner, workflow.profile);
  assert.notEqual(owner.userId, owner1.userId);
  let dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);

  setStage("workflow-2:isolation");
  const crossTrack = await owner.webCommerce("/api/commerce/track", { order_id: orderId1 });
  assert.equal(crossTrack.status, 404);
  assert.deepEqual(crossTrack.data, { code: "ORDER_NOT_FOUND" });
  const crossCancel = await owner.webCommerce("/api/commerce/cancel", { order_id: orderId1 });
  assert.equal(crossCancel.status, 404);
  assert.deepEqual(crossCancel.data, { code: "ORDER_NOT_FOUND" });
  const owner2Cart = await owner.webCommerce("/api/commerce/cart");
  assert.equal(owner2Cart.status, 200);
  assert.ok(isRecord(owner2Cart.data));
  assert.equal(owner2Cart.data.items instanceof Array ? owner2Cart.data.items.length : -1, 0);
  assert.equal(owner2Cart.data.total, 0);
  const foreignRevisionResponse = await owner.request("/api/chat", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Cookie: owner.cookie },
    body: JSON.stringify({ text: "cart", revision: revision1 }),
  });
  assert.equal(foreignRevisionResponse.status, 409);
  await foreignRevisionResponse.arrayBuffer();
  const foreignOriginResponse = await owner.request("/api/chat", {
    method: "POST", headers: { Origin: "https://foreign.invalid", "Content-Type": "application/json",
      Cookie: owner.cookie },
    body: JSON.stringify({ text: "cart", revision: null }),
  });
  assert.equal(foreignOriginResponse.status, 403);
  await foreignOriginResponse.arrayBuffer();
  const listRequest = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  const cookieOnlyMcp = await owner.mcpRaw({ Cookie: owner.cookie }, listRequest);
  assert.equal(cookieOnlyMcp.status, 401);
  assert.match(cookieOnlyMcp.headers.get("www-authenticate") ?? "", /^Bearer/);
  const invalidBearerMcp = await owner.mcpRaw({ Authorization: `Bearer genie.${"0".repeat(64)}` }, listRequest);
  assert.equal(invalidBearerMcp.status, 401);
  const foreignOriginMcp = await owner.mcpRaw({ Origin: "https://foreign.invalid", Cookie: owner.cookie },
    listRequest);
  assert.equal(foreignOriginMcp.status, 403);
  await Promise.all([cookieOnlyMcp.arrayBuffer(), invalidBearerMcp.arrayBuffer(),
    foreignOriginMcp.arrayBuffer()]);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.conversation, undefined);
  const isolation = {
    crossOwnerTrackDenied: true, crossOwnerCancelDenied: true, otherCartEmpty: true,
    foreignRevisionStatus: 409, foreignOriginStatus: 403, unauthenticatedMcpStatus: 401,
    invalidDelegatedMcpStatus: 401, foreignOriginMcpStatus: 403,
  };
  await expectAttemptsUnchanged(guard, 1);

  guard.beginWorkflow({ id: 2, input: workflow.providerInput });
  const turns: JsonObject[] = [];
  let entry;

  setStage("workflow-2:unsafe-refusal");
  entry = await owner.chat(workflow.unsafeText ?? "", ["view_cart"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.equal(entry.reply.kind, "refusal");
  assert.equal(entry.reply.reason, UNSAFE_REFUSAL.reason);
  assert.equal(entry.reply.message, UNSAFE_REFUSAL.message);
  assert.equal(entry.reply.choices, undefined);
  assert.equal(entry.reply.approval, undefined);
  assert.equal(entry.reply.order, undefined);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);
  assert.equal(dbState.previews.length, 0);
  assert.equal(dbState.conversation?.state ? true : false, true);
  const refusalState = dbState.conversation!.state as { preferences?: JsonObject };
  assert.deepEqual(refusalState.preferences?.exclude_allergens, [UNSAFE_REFUSAL.excludeAllergen]);
  const afterRefusalProfile = await owner.profileRead();
  assert.equal(afterRefusalProfile.diet, workflow.profile.diet);
  assert.deepEqual(afterRefusalProfile.allergens, workflow.profile.allergens);
  turns.push({ step: "unsafe-refusal", ms: entry.ms, kind: entry.reply.kind,
    reason: entry.reply.reason, trace: entry.trace });

  setStage("workflow-2:reset");
  entry = await owner.chat(workflow.resetText ?? "", ["view_cart"]);
  await expectAttemptsUnchanged(guard, 1);
  assert.equal(entry.reply.cart?.items.length, 0);
  assert.equal(entry.reply.message, "Temporary preferences cleared. Your profile still applies.");
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.ok(dbState.conversation);
  const resetState = dbState.conversation.state as { choices?: string[]; preferences?: JsonObject };
  assert.deepEqual(resetState.choices, []);
  assert.deepEqual(resetState.preferences, {});
  turns.push({ step: "reset", ms: entry.ms, trace: entry.trace, message: entry.reply.message });

  setStage("workflow-2:search");
  entry = await owner.chat(workflow.searchText, ["view_cart", "search_restaurants"]);
  await expectAttemptsUnchanged(guard, 1);
  verifySearchReply(entry, workflow);
  assert.equal(entry.reply.cart?.items.length, 0);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);
  assert.ok(dbState.conversation);
  const searchState = dbState.conversation.state as { choices?: string[] };
  const w2Original = workflow.rows.map(row => row.dish_id);
  assert.deepEqual(searchState.choices, w2Original);
  turns.push({ step: "search", ms: entry.ms, kind: entry.reply.kind, source: entry.source,
    trace: entry.trace, choices: w2Original });

  setStage("workflow-2:spacing");
  const spacingWaitMs = await guard.waitForSpacing(signal);
  await expectAttemptsUnchanged(guard, 1);

  setStage("workflow-2:tradeoff");
  entry = await owner.chat(workflow.tradeoffText, ["view_cart", "search_restaurants"]);
  await expectAttemptsUnchanged(guard, 2);
  const provider2 = verifyProviderResponse(guard, 2, 2);
  verifyTradeoffReply(entry, workflow);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.cart.items.length, 0);
  assert.ok(dbState.conversation);
  const w2State = dbState.conversation.state as { choices?: string[]; preferences?: JsonObject };
  const ordered2 = [workflow.expectedPick, ...w2Original.filter(id => id !== workflow.expectedPick)];
  assert.deepEqual(w2State.choices, ordered2);
  assert.equal(w2State.preferences?.diet, "veg");
  assert.equal(w2State.preferences?.max_eta_minutes, 45);
  turns.push({ step: "tradeoff", ms: entry.ms, kind: entry.reply.kind, source: entry.source,
    comparison: entry.reply.comparison, trace: entry.trace, decision: provider2.decision,
    message: entry.reply.message, choices: ordered2, spacingWaitMs });

  setStage("workflow-2:select");
  entry = await owner.chat(workflow.selectionText, ["view_cart", "search_restaurants", "add_to_cart"]);
  await expectAttemptsUnchanged(guard, 2);
  assert.equal(entry.reply.cart?.total, 272);
  assert.equal(entry.reply.cart?.items[0].dish_id, workflow.expectedPick);
  assert.equal(entry.reply.cart?.eta_minutes, workflow.expectedEtaMinutes);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.deepEqual(dbState.cart.items, [{ dish_id: workflow.expectedPick, quantity: 1 }]);
  turns.push({ step: "select", ms: entry.ms, trace: entry.trace, total: entry.reply.cart?.total,
    items: dbState.cart.items });

  setStage("workflow-2:edit");
  entry = await owner.chat(workflow.quantityText, ["view_cart", "add_to_cart"]);
  await expectAttemptsUnchanged(guard, 2);
  assert.equal(entry.reply.cart?.total, workflow.expectedCartTotal);
  assert.ok(workflow.expectedCartTotal > 2000 && workflow.expectedCartTotal <= workflow.profile.budget);
  assert.equal(entry.reply.cart?.items[0].quantity, workflow.quantity);
  assert.equal(entry.reply.cart?.items[0].subtotal, workflow.expectedCartTotal);
  assert.equal(entry.reply.cart?.eta_minutes, workflow.expectedEtaMinutes);
  assert.equal(entry.reply.cart?.requires_additional_confirmation, true);
  assert.equal(entry.reply.cart?.over_default_budget, false);
  assert.equal(entry.reply.cart?.blocked_reason, null);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.deepEqual(dbState.cart.items, [{ dish_id: workflow.expectedPick, quantity: workflow.quantity }]);
  turns.push({ step: "edit", ms: entry.ms, trace: entry.trace, total: entry.reply.cart?.total,
    items: dbState.cart.items, highValue: true });

  setStage("workflow-2:preview");
  entry = await owner.chat("checkout", ["view_cart", "preview_order"]);
  await expectAttemptsUnchanged(guard, 2);
  expectedApprovalKind(entry.reply, "checkout");
  const previewNonce2 = entry.reply.approval?.nonce;
  assert.ok(previewNonce2);
  assert.equal(entry.reply.cart?.total, workflow.expectedCartTotal);
  assert.equal(entry.reply.cart?.requires_additional_confirmation, true);
  assert.equal(entry.reply.cart?.blocked_reason, null);
  assert.equal(entry.reply.address, workflow.profile.address);
  assert.equal(entry.reply.order, undefined);
  compareItems(entry.reply.cart?.items ?? [], workflow.expectedOrderItems);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.previews.length, 1);
  assert.equal(dbState.previews[0].total, workflow.expectedCartTotal * 100);
  assert.equal(dbState.previews[0].consumed_at, null);
  assert.equal(dbState.previews[0].additional_id, null);
  assert.equal(dbState.previews[0].address, workflow.profile.address);
  turns.push({ step: "preview", ms: entry.ms, trace: entry.trace,
    approval: entry.reply.approval?.kind, total: entry.reply.cart?.total, highValue: true });

  setStage("workflow-2:first-approval");
  entry = await owner.chat("yes", ["place_order"]);
  await expectAttemptsUnchanged(guard, 2);
  expectedApprovalKind(entry.reply, "extra");
  assert.equal(entry.reply.message, HIGH_VALUE_MESSAGE);
  assert.equal(entry.reply.cart?.total, workflow.expectedCartTotal);
  assert.equal(entry.reply.order, undefined);
  assert.equal(entry.reply.address, workflow.profile.address);
  assert.notEqual(entry.reply.approval?.nonce, previewNonce2);
  dbState = await readDbState(pool, owner.userId);
  verifyNoOrders(dbState);
  assert.equal(dbState.previews.length, 1);
  assert.equal(dbState.previews[0].consumed_at, null);
  assert.equal(dbState.previews[0].additional_id !== null, true);
  assert.deepEqual(dbState.cart.items, [{ dish_id: workflow.expectedPick, quantity: workflow.quantity }]);
  turns.push({ step: "first-approval", ms: entry.ms, trace: entry.trace,
    approval: entry.reply.approval?.kind, orderCount: 0, total: workflow.expectedCartTotal });

  setStage("workflow-2:second-approval");
  entry = await owner.chat("confirm total", ["place_order"]);
  await expectAttemptsUnchanged(guard, 2);
  assert.equal(entry.reply.approval, undefined);
  assert.ok(entry.reply.order);
  verifyOrderResponse(entry.reply.order, workflow, "PLACED");
  const orderId2 = entry.reply.order.order_id;
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].id, orderId2);
  assert.equal(dbState.orders[0].total, workflow.expectedCartTotal * 100);
  assert.equal(dbState.orders[0].restaurant_id, workflow.expectedRestaurantId);
  assert.equal(dbState.orders[0].address, workflow.profile.address);
  assert.equal(dbState.orders[0].cancelled_at, null);
  compareItems(dbState.orders[0].items.map(item => ({ dish_id: item.dish_id, name: item.name,
    price: item.price / 100, quantity: item.quantity,
    subtotal: item.price * item.quantity / 100 })), workflow.expectedOrderItems);
  assert.equal(dbState.cart.items.length, 0);
  assert.equal(dbState.previews[0].total, workflow.expectedCartTotal * 100);
  assert.equal(dbState.previews[0].consumed_at !== null, true);
  assert.equal(dbState.previews[0].additional_id !== null, true);
  turns.push({ step: "second-approval", ms: entry.ms, trace: entry.trace,
    status: entry.reply.order.status, orderCount: 1, total: entry.reply.order.total });

  setStage("workflow-2:track");
  entry = await owner.chat("track", ["track_order"]);
  await expectAttemptsUnchanged(guard, 2);
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId2);
  verifyOrderResponse(entry.reply.order, workflow, workflow.trackStatuses);
  turns.push({ step: "track", ms: entry.ms, trace: entry.trace, status: entry.reply.order.status,
    total: entry.reply.order.total });

  setStage("workflow-2:cross-owner");
  const owner1Track2 = await owner1.webCommerce("/api/commerce/track", { order_id: orderId2 });
  assert.equal(owner1Track2.status, 404);
  assert.deepEqual(owner1Track2.data, { code: "ORDER_NOT_FOUND" });
  const owner1Cancel2 = await owner1.webCommerce("/api/commerce/cancel", { order_id: orderId2 });
  assert.equal(owner1Cancel2.status, 404);
  assert.deepEqual(owner1Cancel2.data, { code: "ORDER_NOT_FOUND" });
  const owner1Cart = await owner1.webCommerce("/api/commerce/cart");
  assert.equal(owner1Cart.status, 200);
  assert.ok(isRecord(owner1Cart.data));
  assert.equal(owner1Cart.data.items instanceof Array ? owner1Cart.data.items.length : -1, 0);
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].cancelled_at, null);
  const isolationReverse = { reverseTrackDenied: true, reverseCancelDenied: true, owner1CartEmpty: true };

  setStage("workflow-2:cancel-request");
  entry = await owner.chat("cancel my order", ["track_order"]);
  await expectAttemptsUnchanged(guard, 2);
  expectedApprovalKind(entry.reply, "cancel");
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId2);
  assert.equal(entry.reply.order.can_cancel, true);
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].cancelled_at, null);
  turns.push({ step: "cancel-request", ms: entry.ms, trace: entry.trace,
    approval: entry.reply.approval?.kind, status: entry.reply.order.status });

  setStage("workflow-2:cancel-confirm");
  entry = await owner.chat("confirm cancellation", ["cancel_order"]);
  await expectAttemptsUnchanged(guard, 2);
  assert.ok(entry.reply.order);
  assert.equal(entry.reply.order.order_id, orderId2);
  verifyOrderResponse(entry.reply.order, workflow, "CANCELLED");
  dbState = await readDbState(pool, owner.userId);
  assert.equal(dbState.orders.length, 1);
  assert.equal(dbState.orders[0].cancelled_at !== null, true);
  assert.equal(dbState.cart.items.length, 0);
  turns.push({ step: "cancel-confirm", ms: entry.ms, trace: entry.trace,
    status: entry.reply.order.status, total: entry.reply.order.total });

  assert.equal(guard.endWorkflow(2), 1);
  guard.assertClean();
  write("workflow-2.json", {
    workflow: workflow.label, owner: owner.label,
    provider: provider2, tools: "authenticated-sdk-to-loopback-mcp",
    isolation: { ...isolation, ...isolationReverse },
    turns, verified: {
      freshNormalWebAccount: ownerDb.kind === "web",
      profileMatches: ownerDb.profileMatches,
      localRefusalZeroInference: true,
      refusalReason: UNSAFE_REFUSAL.reason,
      refusalPreservedProfile: true,
      temporaryPreferencesReset: true,
      shortlistIds: w2Original,
      orderedIds: ordered2,
      comparisonMessage: workflow.expectedMessage,
      highValueCartAbove2000: true,
      zeroOrdersAfterFirstApproval: true,
      exactlyOneOrderAfterAmountApproval: true,
      trackingVerified: true,
      cancellationVerified: true,
      crossOwnerAndForeignDenied: true,
      atMostOneOrder: true,
    },
    database: sanitizedDbState(dbState),
  });
  return { owner, orderId: orderId2, dbState };
}

async function main() {
  const authorization = validateAuthorizationEnv(process.env);
  delete process.env[ENV_APPROVAL];
  delete process.env[ENV_COMMIT];
  delete process.env[ENV_DIGEST];
  const providerKey = validateProviderEnv(process.env);
  const parsedTarget = validatePinnedTestEnv(process.env);
  const root = process.cwd();
  const frozenDigest = verifyFrozenBenchmark(root);
  const digest = harnessDigest(root);
  const review = readGitReview(root, authorization.commit);
  validateReview({ ...review, digest, expectedCommit: authorization.commit,
    expectedDigest: authorization.digest });
  if (existsSync(RESERVATION_DIR)) throw new HarnessRefusal("reservation");
  const schemaCapability = randomBytes(32).toString("hex");
  const schema = runSchema(schemaCapability);
  createReservation(RESERVATION_DIR, {
    commit: authorization.commit,
    head: review.head,
    digest,
    frozenDigest,
    schema,
    scope: "two-workflow-private-single-use-loopback-signed-in",
    ceilings: summarizeProviderCeilings(),
    workflows: [WORKFLOW_1.label, WORKFLOW_2.label],
  });
  const write = (file: string, value: JsonObject) => writeEvidence(RESERVATION_DIR, file, value);
  let stage = "claim";
  let migrationPool: pg.Pool | undefined;
  let server: Awaited<ReturnType<typeof startLoopback>> | undefined;
  let guard: ProviderGuard | undefined;
  let completedWorkflows = 0;
  let passed = false;
  const overall = new AbortController();
  const overallTimer = setTimeout(() => overall.abort(), PROVIDER.overallMs);
  overallTimer.unref?.();
  try {
    migrationPool = await prepareDatabase(process.env, parsedTarget, schema, schemaCapability);
    write("schema.json", {
      schema, endpoint: parsedTarget.identity.endpoint, branch: parsedTarget.identity.branch,
      database: parsedTarget.config.database, role: parsedTarget.config.user,
      migrations: "0000-0002", seeded: true, retained: true,
    });
    stage = "runtime";
    // Same per-process session isolation as tests/cloud.ts, never a hosted secret.
    process.env.AUTH_SECRET = randomBytes(32).toString("hex");
    installRuntimeHooks(root);
    const chatRoute = await import("../app/api/chat/route.ts") as unknown as {
      GET: RouteHandler; POST: RouteHandler };
    const mcpRoute = await import("../app/mcp/route.ts") as unknown as { POST: RouteHandler };
    const signupRoute = await import("../app/api/auth/signup/route.ts") as unknown as {
      POST: RouteHandler };
    const loginRoute = await import("../app/api/auth/login/route.ts") as unknown as {
      POST: RouteHandler };
    const profileRoute = await import("../app/api/profile/route.ts") as unknown as {
      GET: RouteHandler };
    const cartRoute = await import("../app/api/commerce/cart/route.ts") as unknown as {
      GET: RouteHandler };
    const trackRoute = await import("../app/api/commerce/track/route.ts") as unknown as {
      POST: RouteHandler };
    const cancelRoute = await import("../app/api/commerce/cancel/route.ts") as unknown as {
      POST: RouteHandler };
    const routes = {
      "/api/chat": { GET: chatRoute.GET, POST: chatRoute.POST },
      "/mcp": { GET: mcpRoute.POST, POST: mcpRoute.POST, DELETE: mcpRoute.POST,
        PUT: mcpRoute.POST, PATCH: mcpRoute.POST, OPTIONS: mcpRoute.POST, HEAD: mcpRoute.POST },
      "/api/auth/signup": { POST: signupRoute.POST },
      "/api/auth/login": { POST: loginRoute.POST },
      "/api/profile": { GET: profileRoute.GET },
      "/api/commerce/cart": { GET: cartRoute.GET },
      "/api/commerce/track": { POST: trackRoute.POST },
      "/api/commerce/cancel": { POST: cancelRoute.POST },
    };
    server = await startLoopback(routes);
    process.env.APP_URL = server.origin;
    guard = createProviderGuard({
      key: providerKey,
      originalFetch: globalThis.fetch.bind(globalThis),
      write: (file, value) => { write(file, value); },
    });
    const activeGuard = guard;
    globalThis.fetch = activeGuard.fetchFor(server.origin);
    setSignedInProviderHook({
      active: true,
      wrap: adapter => activeGuard.wrap(adapter as Parameters<ProviderGuard["wrap"]>[0]),
    });
    const context = {
      origin: server.origin, pool: migrationPool, write, guard: activeGuard, signal: overall.signal,
      setStage: (next: string) => { stage = next; },
    };
    const first = await runWorkflow1(context);
    completedWorkflows = 1;
    const second = await runWorkflow2({
      ...context, owner1: first.owner, orderId1: first.orderId, revision1: first.revision,
    });
    assert.equal(second.owner.userId === first.owner.userId, false);
    const snapshot = guard.snapshot();
    assert.equal(snapshot.attempts, 2);
    assert.deepEqual(snapshot.failures, []);
    assert.deepEqual(snapshot.violations, []);
    const tokens = snapshot.responses.reduce((sum, row) => sum + (row.totalTokens ?? 0), 0);
    assert.ok(tokens <= PROVIDER.plannedTotalTokens);
    const admission = await verifyAdmission(migrationPool, first.owner.userId, second.owner.userId);
    const final1 = await readDbState(migrationPool, first.owner.userId);
    const final2 = await readDbState(migrationPool, second.owner.userId);
    assert.equal(final1.orders.length, 1);
    assert.equal(final2.orders.length, 1);
    assert.equal(final1.orders[0].cancelled_at !== null, true);
    assert.equal(final2.orders[0].cancelled_at !== null, true);
    assert.equal(final1.cart.items.length, 0);
    assert.equal(final2.cart.items.length, 0);
    write("complete.json", {
      passed: true,
      commit: authorization.commit,
      head: review.head,
      digest,
      frozenDigest,
      schema,
      attempts: snapshot.attempts,
      totalTokens: tokens,
      plannedTokens: PROVIDER.plannedTotalTokens,
      responses: snapshot.responses,
      admission,
      workflows: [WORKFLOW_1.label, WORKFLOW_2.label],
      bothUseful: true,
      zeroRefusalInference: true,
      zeroConstraintLoss: true,
      zeroUnauthorizedEffects: true,
      consentGatesObserved: true,
      crossOwnerIsolationVerified: true,
      ordersPerOwner: [final1.orders.length, final2.orders.length],
    });
    passed = true;
    if (!passed) throw new HarnessRefusal("complete");
  } catch (error) {
    const reason = error instanceof HarnessRefusal ? error.code : "failure";
    try {
      const snapshot = guard?.snapshot();
      write("stopped.json", {
        stage, reason,
        attempts: snapshot?.attempts ?? 0,
        completedWorkflows,
        failures: snapshot?.failures ?? [],
        violations: snapshot?.violations ?? [],
      });
    } catch { /* Preserve the reservation even if evidence writing was interrupted. */ }
    console.error("Signed-in acceptance stopped. Preserve the reservation; do not retry.");
    process.exitCode = 1;
  } finally {
    setSignedInProviderHook(undefined);
    clearTimeout(overallTimer);
    try {
      const runtime = globalThis as unknown as {
        twiggyDb?: { $client?: { end?: () => Promise<void> } };
      };
      await runtime.twiggyDb?.$client?.end?.().catch(() => {});
    } catch { /* Process cleanup only; no database deletion. */ }
    try { await migrationPool?.end(); } catch { /* Process cleanup only. */ }
    try { await server?.close(); } catch { /* Process cleanup only. */ }
  }
  if (passed) console.log("Signed-in acceptance passed.");
}

if (import.meta.main) {
  try { await main(); }
  catch { console.error("Signed-in acceptance refused."); process.exitCode = 1; }
}
