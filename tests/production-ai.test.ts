import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { drizzle } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { reserveTradeoff } from "../lib/auth/requests.ts";
import { memory, turn, type Tools } from "../lib/agent/contracts.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import { productionInterpreter, assistanceEnabled, comparisonSource } from "../lib/agent/production.ts";

const text = "Help me choose: What good are the savings when the wait is that long?";
const request = { text, revision: null, aiConsent: true };
const config = { NODE_ENV: "production" as const, TWIGGY_ENV: "production", VERCEL_ENV: "production", GENIE_INFERENCE: "groq-free-zdr",
  GENIE_MODEL: "openai/gpt-oss-120b", GENIE_BENCHMARK: "off", GENIE_GROQ_KEY: `gsk_${"x".repeat(52)}` };

function configure(t: TestContext) {
  const original = process.env;
  process.env = { ...config };
  t.after(() => { process.env = original; });
}

test("server activation fails closed on absent, incomplete, preview, legacy or conflicting configuration", t => {
  assert.equal(assistanceEnabled(), false);
  configure(t);
  assert.equal(assistanceEnabled(), true);
  for (const key of Object.keys(config)) {
    process.env = { ...config };
    delete process.env[key];
    assert.equal(assistanceEnabled(), false, key);
  }
  for (const change of [{ GENIE_INFERENCE: "on" }, { GENIE_INFERENCE: "openrouter-free" },
    { GENIE_MODEL: "openai/gpt-oss-20b" }, { GENIE_GROQ_KEY: "invalid" }, { GENIE_GROQ_KEY: " " },
    { GENIE_PROVIDER: "other" }, { GENIE_BENCHMARK: "on" }, { TWIGGY_ENV: "test" }, { VERCEL_ENV: "preview" }]) {
    process.env = { ...config, ...change };
    assert.equal(assistanceEnabled(), false);
    assert.equal(productionInterpreter(request, "a", new AbortController().signal), undefined);
  }
  assert.equal(comparisonSource(true, undefined), "unavailable");
  assert.equal(comparisonSource(false, undefined), "local");
});

test("comparison opt-in is an optional strict boolean and cannot accompany an approval or command", () => {
  assert.ok(turn.safeParse(request).success);
  assert.ok(turn.safeParse({ text, revision: null }).success);
  for (const change of [{ aiConsent: "true" }, { aiConsent: 1 }, { model: "other" },
    { text: "yes" }, { text: "add first" }, { nonce: crypto.randomUUID() }]) {
    assert.equal(turn.safeParse({ ...request, ...change }).success, false);
  }
});

// Mock the pg transport only. Drizzle emits the actual BEGIN, conditional
// upserts and COMMIT/ROLLBACK. Model exclusive row locks until transaction end.
function ledger(t: TestContext) {
  const rows = new Map<string, { hits: number; until: number }>();
  const locks = new Map<string, Promise<void>>();
  const commands: string[] = [];
  let now = 0;
  class MockPool {
    async query(config: { text: string }, params: unknown[]) {
      const client = await this.connect();
      try {
        const result = await client.query(config, params);
        await client.query({ text: "commit" }, []);
        return result;
      } finally { client.release(); }
    }
    async connect() {
      const pending = new Map<string, { hits: number; until: number }>();
      const release: (() => void)[] = [];
      return {
        release() { for (const unlock of release) unlock(); },
        async query({ text }: { text: string }, params: unknown[]) {
          commands.push(text);
          if (text === "commit") for (const [key, row] of pending) rows.set(key, row);
          if (["begin", "commit", "rollback"].includes(text)) return { rows: [] };
          assert.match(text, /^insert into "request_limits".*on conflict \("bucket"\) do update set .*where .*"resets_at" <= .* or .*"hits" < .*returning "hits"/);
          const key = String(params[0]), seconds = Number(params[1]), max = Number(params.at(-1));
          const wait = locks.get(key);
          locks.set(key, new Promise<void>(resolve => release.push(resolve)));
          await wait;
          const current = rows.get(key);
          const row = current && current.until > now ? { ...current, hits: current.hits + 1 } :
            { hits: 1, until: now + seconds };
          if (row.hits > max) return { rows: [] };
          pending.set(key, row);
          return { rows: [[row.hits]] };
        },
      };
    }
  }
  const runtime = globalThis as typeof globalThis & { twiggyDb?: unknown };
  assert.equal(runtime.twiggyDb, undefined);
  runtime.twiggyDb = drizzle(new MockPool() as unknown as Pool);
  t.after(() => { delete runtime.twiggyDb; });
  return { rows, commands, advance(seconds: number) { now += seconds; } };
}

test("MOCK SQL: concurrent owners share one slot, denied reservations roll back and both daily caps hold", async t => {
  const { rows, commands, advance } = ledger(t);
  const race = await Promise.all(["a", "a", "b", "c"].map(id => reserveTradeoff(id)));
  assert.equal(race.filter(Boolean).length, 1);
  assert.equal(commands.filter(c => c === "rollback").length, 3);
  assert.equal(rows.size, 3);
  assert.deepEqual(rows.get("tradeoff:interval"), { hits: 1, until: 80 });
  assert.ok(commands.some(c => c.includes("statement_timestamp()")));
  const owner = ["a", "a", "b", "c"][race.indexOf(true)];
  advance(69);
  assert.equal(await reserveTradeoff("blocked"), false);
  assert.ok(!rows.has("tradeoff:owner:blocked"));
  advance(11);
  assert.equal(await reserveTradeoff(owner), true);
  advance(80);
  assert.equal(await reserveTradeoff(owner), false);
  for (let i = 0; i < 4; i++) {
    assert.equal(await reserveTradeoff(`other-${i}`), true);
    advance(80);
  }
  assert.equal(await reserveTradeoff("seventh"), false);
  assert.ok(!rows.has("tradeoff:owner:seventh"));
  assert.deepEqual(rows.get("tradeoff:global"), { hits: 6, until: 86400 });
  assert.deepEqual(rows.get(`tradeoff:owner:${owner}`), { hits: 2, until: 86400 });
  advance(86400);
  assert.ok(await reserveTradeoff(owner));
  assert.equal(rows.get("tradeoff:global")?.hits, 1);
});

const dishes = [
  { name: "One", dish_id: "D0001", rating: 4.5, price: 120, eta_minutes: 35, spice_level: 1 },
  { name: "Two", dish_id: "D0002", rating: 4.1, price: 145, eta_minutes: 20, spice_level: 2 },
];
const limits = { max_total: 300, quantity: 2, max_eta_minutes: 40, diet: "veg", exclude_allergens: ["soy"] };
async function compare(owner: string, input = request, allergens = ["peanut"]) {
  const state = memory.parse({ preferences: limits, choices: dishes.map(d => d.dish_id) });
  const calls: string[] = [];
  const tools = { async call(name: string) {
    calls.push(name);
    if (name === "view_cart") return { items: [], constraints: {}, total: 0, version: 0 };
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R001", name: "Venue", rating: 4, dishes }] };
    throw Error("unexpected write");
  } } as Tools;
  const parsed = turn.parse(input);
  const interpret = productionInterpreter(parsed, owner, new AbortController().signal);
  const reply = await runChatTurn(parsed, state, { city: "Delhi", diet: "veg", budget: 500, allergens },
    tools, undefined, interpret);
  assert.equal(reply.order, undefined);
  assert.equal(state.pending, undefined);
  assert.ok(calls.every(c => c === "view_cart" || c === "search_restaurants"));
  return { reply, state, source: comparisonSource(parsed.aiConsent, reply.comparison) };
}

function answer(args: unknown) {
  return Response.json({ model: config.GENIE_MODEL, usage: { prompt_tokens: 210, completion_tokens: 30 },
    choices: [{ message: { tool_calls: [{ type: "function", function: {
      name: "interpret_preference", arguments: JSON.stringify(args) } }] } }] });
}

test("MOCK: explicit single-turn consent sends only the validated excerpt and axes after commit", async t => {
  configure(t);
  const { commands } = ledger(t);
  const fetch = t.mock.method(globalThis, "fetch", async () => answer({ primary: "speed" }));
  for (const aiConsent of [false, undefined]) {
    assert.equal(productionInterpreter({ text, aiConsent }, "a", new AbortController().signal), undefined);
  }
  const local = await compare("a", { ...request, aiConsent: false });
  assert.equal(local.source, "local");
  assert.equal(local.reply.kind, "clarification");
  assert.equal(commands.length, 0);
  const { reply, state, source } = await compare("owner-private");
  assert.equal(source, config.GENIE_MODEL);
  assert.deepEqual(state.preferences, limits);
  assert.deepEqual(state.choices, ["D0002", "D0001"]);
  assert.match(reply.message, /₹290.*15 min sooner.*₹240.*₹50 less/);
  assert.equal(fetch.mock.callCount(), 1);
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(init?.redirect, "error");
  const body = JSON.parse(String(init?.body));
  assert.equal(body.model, config.GENIE_MODEL);
  assert.equal(body.messages.length, 2);
  assert.deepEqual(JSON.parse(body.messages[1].content), {
    excerpt: "what good are the savings when the wait is that long?", axes: ["price", "speed"] });
  assert.doesNotMatch(String(init?.body), /owner-private|peanut|soy|D000|Delhi|gsk_|Venue/);
  assert.equal((await compare("a", { ...request, aiConsent: false })).source, "local");
  assert.equal(fetch.mock.callCount(), 1);
});

test("MOCK: sensitive, ambiguous or hard clauses and unknown allergy refusal never reserve or infer", async t => {
  configure(t);
  const { commands } = ledger(t);
  const fetch = t.mock.method(globalThis, "fetch", async () => answer({ primary: "price" }));
  for (const extra of ["a@example.invalid", "flat 12", "no soy", "under 400", "gsk_private", "price.me",
    "confirm total", "D0002", "customer 123", "aaj\nwait", "i am bill", "i. a. m."]) {
    await compare("a", { ...request, text: `${text} ${extra}` });
  }
  const refusal = await compare("a", request, ["mustard"]);
  assert.equal(refusal.reply.reason, "unknown-allergy");
  assert.equal(productionInterpreter({ ...request, text: "Help me choose: I'm Bill, speed over price" },
    "a", new AbortController().signal), undefined);
  assert.equal(commands.length, 0);
  assert.equal(fetch.mock.callCount(), 0);
});

test("MOCK: timeout, HTTP failure, untrusted output and quota denial retain local result; no retry or refund", async t => {
  configure(t);
  const { commands, rows, advance } = ledger(t);
  const timer = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => timer.signal);
  const committed: string[] = [];
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    committed.push(commands.at(-1)!);
    switch (committed.length) {
      case 1: return new Response("", { status: 429 });
      case 2: return new Response("{");
      case 3: return answer({ primary: "speed", confirmed: true, max_total: 900 });
      case 4: return answer({ primary: "rating" });
      default: timer.abort(new DOMException("timeout", "TimeoutError")); return answer({ primary: "speed" });
    }
  });
  const local = await compare("a", { ...request, aiConsent: false });
  for (const owner of ["a", "a", "a", "b", "b", "c"]) {
    const result = await compare(owner);
    assert.equal(result.source, "unavailable");
    assert.deepEqual(result.reply, { ...local.reply, comparison: "fallback" });
    assert.deepEqual(result.state.preferences, limits);
    advance(80);
  }
  assert.equal(fetch.mock.callCount(), 5);
  assert.deepEqual(committed, Array(5).fill("commit"));
  assert.deepEqual(timeout.mock.calls.map(call => call.arguments[0]), Array(5).fill(8000));
  assert.equal(rows.get("tradeoff:global")?.hits, 5);
  assert.equal(rows.get("tradeoff:owner:a")?.hits, 2);
  assert.equal(rows.get("tradeoff:owner:c")?.hits, 1);
});

test("MOCK: a concurrent request cannot dispatch while an admitted call is failing", async t => {
  configure(t);
  const { rows } = ledger(t);
  const started = Promise.withResolvers<void>();
  const pending = Promise.withResolvers<Response>();
  const fetch = t.mock.method(globalThis, "fetch", () => {
    started.resolve();
    return pending.promise;
  });
  const first = compare("a");
  await started.promise;
  const second = await compare("b");
  assert.equal(second.source, "unavailable");
  pending.reject(Error("mock network failure"));
  assert.equal((await first).source, "unavailable");
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(rows.get("tradeoff:global")?.hits, 1);
  assert.equal(rows.get("tradeoff:owner:a")?.hits, 1);
  assert.equal(rows.has("tradeoff:owner:b"), false);
});
