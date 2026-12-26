import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { after, test } from "node:test";
import { choose, localPriority, preference } from "../lib/agent/tradeoff.ts";
import { ground } from "../lib/agent/policy.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import { tradeoffAdapter } from "../lib/agent/inference.ts";
import { cities } from "../lib/profile.ts";
import { needsExtra } from "../lib/commerce/policy.ts";
import { memory, type Choice, type Tools } from "../lib/agent/contracts.ts";
import {
  HIGH_VALUE_MESSAGE, UNSAFE_REFUSAL, WORKFLOW_1, WORKFLOW_2, choiceMatchesFixture,
  ENV_APPROVAL, ENV_COMMIT, ENV_DIGEST, FROZEN_BENCHMARK_DIGEST, HARNESS_FILES,
  PROVIDER, RESERVATION_DIR, SIGNED_IN_APPROVAL, hardConstraintsSatisfied,
  type ChoiceFixture, type ProviderInput, type WorkflowFixture,
} from "./signed-in-cases.ts";
import {
  HarnessRefusal, assertSafeEvidence, buildPatchedInferenceSource, createReservation,
  frozenBenchmarkDigest, harnessDigest, sha256Files, startLoopback, validateAuthorizationEnv,
  validatePinnedTestEnv, validateProviderEnv, validateReview, validateTestTarget, verifyFrozenBenchmark, writeEvidence,
} from "./signed-in-harness.ts";
import {
  createProviderGuard, type ProviderAdapter, type ProviderGuardOptions,
} from "./signed-in-provider.ts";
import { verifySearchReply, verifyTradeoffReply } from "./signed-in-live.ts";

const tempDirs: string[] = [];
after(() => {
  for (const directory of tempDirs) rmSync(directory, { recursive: true, force: true });
});
function tempDir() {
  const directory = mkdtempSync(join(tmpdir(), "twiggy-signedin-test-"));
  tempDirs.push(directory);
  return directory;
}

function childEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    SystemRoot: process.env.SystemRoot ?? "",
    WINDIR: process.env.WINDIR ?? "",
    PATH: process.env.PATH ?? "",
  } as NodeJS.ProcessEnv;
}

function refusalCode(code: string) {
  return (error: unknown) => error instanceof HarnessRefusal && error.code === code;
}

function pinnedEnv(overrides: Record<string, string | undefined> = {}) {
  const host = "ep-fixture.eu-central-1.aws.neon.tech";
  return {
    TWIGGY_ENV: "test",
    TEST_DATABASE_URL: `postgresql://twiggy_test:synthetic@${host}/twiggy_testing?sslmode=verify-full`,
    TEST_DATABASE_CONFIRM: `${host}/twiggy_testing`,
    TEST_NEON_BRANCH_ID: "br-fixture",
    TEST_EXCLUDED_ENDPOINT_IDS: "ep-dev,ep-production,ep-preview",
    GENIE_GROQ_KEY: "synthetic-provider-key",
    GENIE_INFERENCE: "off",
    GENIE_BENCHMARK: "off",
    GENIE_MODEL: "",
    ...overrides,
  } as Record<string, string | undefined>;
}

function catalog() {
  const raw = execFileSync("python", ["scripts/catalogue.py"], {
    encoding: "utf8", maxBuffer: 50_000_000, stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(raw) as {
    restaurants: { id: string; name: string; city: string; cuisine: string; lat: number; lng: number;
      rating: number; is_open: boolean }[];
    dishes: { id: string; restaurant_id: string; name: string; veg_type: string;
      jain_friendly: boolean; spice_level: number; allergens: string[]; price: number;
      prep_minutes: number; rating: number }[];
  };
}

function sphericalEta(restaurant: { lat: number; lng: number }, prep: number) {
  const [lat, lng] = cities.Delhi;
  const radians = Math.PI / 180;
  const h = Math.sin((lat - restaurant.lat) * radians / 2) ** 2 +
    Math.cos(lat * radians) * Math.cos(restaurant.lat * radians) *
    Math.sin((lng - restaurant.lng) * radians / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
  return prep + Math.ceil(km * 60 / 20);
}

function fixtureChoices(id: "D0522" | "D1703" | "D2007" | "D2623"): ChoiceFixture {
  const workflow = id === "D0522" || id === "D1703" ? WORKFLOW_1 : WORKFLOW_2;
  const row = workflow.rows.find(entry => entry.dish_id === id);
  assert.ok(row);
  return row;
}

function independentShortlist(data: ReturnType<typeof catalog>, workflow: WorkflowFixture) {
  const parsed = ground(workflow.searchText);
  assert.equal(parsed.issue, undefined);
  const restaurants = new Map(data.restaurants.map(restaurant => [restaurant.id, restaurant]));
  const menus = [];
  for (const restaurant of data.restaurants) {
    if (restaurant.city !== "Delhi" || !restaurant.is_open) continue;
    const dishes = data.dishes.filter(dish => dish.restaurant_id === restaurant.id).filter(dish => {
      if (dish.veg_type !== "veg" || dish.allergens.includes("soy")) return false;
      if (parsed.preferences.max_total && dish.price > parsed.preferences.max_total) return false;
      if (parsed.preferences.max_eta_minutes &&
          sphericalEta(restaurant, dish.prep_minutes) > parsed.preferences.max_eta_minutes) return false;
      return true;
    }).map(dish => {
      const etaMinutes = sphericalEta(restaurant, dish.prep_minutes);
      return { ...dish, dish_id: dish.id, restaurant_id: restaurant.id, restaurant: restaurant.name,
        cuisine: restaurant.cuisine, restaurantRating: restaurant.rating, eta_minutes: etaMinutes,
        over_default_budget: dish.price > workflow.profile.budget };
    });
    if (!dishes.length) continue;
    const fastest = Math.min(...dishes.map(dish => dish.eta_minutes));
    menus.push({ restaurant, dishes, fastest });
  }
  menus.sort((left, right) => right.restaurant.rating - left.restaurant.rating ||
    left.fastest - right.fastest || left.restaurant.id.localeCompare(right.restaurant.id));
  const choices = menus.slice(0, 20).flatMap(menu => menu.dishes);
  const query = parsed.preferences.query ?? "";
  const matchesQuery = (dish: typeof choices[number]) => {
    if (!query) return true;
    if (` ${dish.cuisine.toLowerCase()} `.includes(` ${query} `)) return true;
    if (` ${dish.name.toLowerCase()} `.includes(` ${query} `)) return true;
    return dish.dish_id.toLowerCase() === query || dish.restaurant_id.toLowerCase() === query;
  };
  const filtered = choices.filter(matchesQuery).filter(dish =>
    (parsed.preferences.max_eta_minutes === undefined || dish.eta_minutes <= parsed.preferences.max_eta_minutes) &&
    (parsed.preferences.max_total === undefined || dish.price <= parsed.preferences.max_total));
  filtered.sort((left, right) =>
    Number(left.price > workflow.profile.budget) - Number(right.price > workflow.profile.budget) ||
    right.rating - left.rating || right.restaurantRating - left.restaurantRating ||
    left.eta_minutes - right.eta_minutes || left.price - right.price ||
    left.dish_id.localeCompare(right.dish_id));
  return { parsed, choices: filtered.slice(0, 6), restaurants };
}

test("predeclared workflows match independently audited catalogue and deterministic baseline", async () => {
  const data = catalog();
  for (const workflow of [WORKFLOW_1, WORKFLOW_2]) {
    const target = independentShortlist(data, workflow);
    assert.equal(target.parsed.preferences.query, workflow.expectedQuery);
    assert.equal(target.parsed.preferences.diet, "veg");
    assert.equal(target.parsed.preferences.max_eta_minutes, workflow.expectedMaxEtaMinutes);
    assert.equal(target.parsed.preferences.max_total, workflow.expectedMaxTotal);
    assert.deepEqual(target.parsed.preferences.exclude_allergens, []);
    assert.deepEqual(target.choices.map(choice => choice.dish_id), workflow.rows.map(row => row.dish_id));
    assert.equal(workflow.rows.length, 6);
    for (let index = 0; index < workflow.rows.length; index++) {
      const expected = workflow.rows[index];
      const actual = target.choices[index];
      assert.ok(choiceMatchesFixture(actual as unknown as Record<string, unknown>, expected,
        workflow.profile.budget));
      assert.ok(hardConstraintsSatisfied(expected, workflow.profile, 1,
        workflow.expectedMaxTotal, workflow.expectedMaxEtaMinutes));
      assert.ok(hardConstraintsSatisfied(expected, workflow.profile, workflow.quantity,
        workflow.expectedMaxTotal, workflow.expectedMaxEtaMinutes));
      assert.ok(actual.eta_minutes <= 45);
    }
    const input = preference(workflow.tradeoffText);
    assert.ok(input);
    assert.deepEqual(input, workflow.providerInput);
    assert.equal(localPriority(input), workflow.localBaseline);
    assert.deepEqual(Object.keys(input).sort(), ["axes", "excerpt"]);
    assert.equal(input.axes.length, 2);
    assert.ok(input.excerpt.length <= 160 && input.excerpt.split(/\s+/).length <= 28);

    const choices = workflow.rows as unknown as Choice[];
    const local = await choose(choices, 1, input);
    assert.equal(local.source, "local");
    assert.equal(local.primary, "clarify");
    assert.match(local.message, /^Which matters more:/);
    assert.equal(local.pick, undefined);
    let seen: unknown;
    const accepted = await choose(choices, 1, input, async given => {
      seen = given;
      return { primary: workflow.expectedDecision.primary };
    });
    assert.deepEqual(seen, workflow.providerInput);
    assert.equal(accepted.source, "accepted");
    assert.equal(accepted.primary, workflow.expectedDecision.primary);
    assert.equal(accepted.pick, workflow.expectedPick);
    assert.equal(accepted.other, workflow.expectedOther);
    assert.equal(accepted.message, workflow.expectedMessage);
    assert.ok(accepted.message.includes(workflow.expectedPrimaryDelta));
    assert.ok(accepted.message.includes(workflow.expectedSecondaryDelta));
    assert.ok(workflow.expectedMessage.includes(fixtureChoices(
      workflow.expectedPick as "D0522" | "D2007").name));
    assert.ok(workflow.expectedMessage.includes(fixtureChoices(
      workflow.expectedOther as "D1703" | "D2623").name));

    const selected = workflow.rows.find(row => row.dish_id === workflow.expectedPick);
    assert.ok(selected);
    assert.equal(selected.price * workflow.quantity, workflow.expectedCartTotal);
    assert.equal(workflow.expectedOrderItems.reduce((sum, item) => sum + item.subtotal, 0),
      workflow.expectedCartTotal);
    assert.equal(workflow.expectedEtaMinutes, selected.eta_minutes);
    assert.equal(workflow.expectedRestaurantId, selected.restaurant_id);
    assert.equal(workflow.requiresAdditionalConfirmation,
      needsExtra(workflow.expectedCartTotal * 100, workflow.profile.budget * 100));
    if (workflow.id === 1) {
      assert.ok(workflow.expectedCartTotal <= 2000);
      assert.ok(workflow.expectedCartTotal <= workflow.profile.budget);
    } else {
      assert.ok(workflow.expectedCartTotal > 2000);
      assert.ok(workflow.expectedCartTotal <= workflow.profile.budget);
    }
  }
  const unsafe = ground(WORKFLOW_2.unsafeText ?? "");
  assert.ok(unsafe.preferences.exclude_allergens?.includes(UNSAFE_REFUSAL.excludeAllergen));
  assert.equal(preference(WORKFLOW_2.unsafeText ?? ""), undefined);
  assert.equal(preference(`Help me choose: ${WORKFLOW_2.unsafeText}`), undefined);
  assert.equal(preference("Help me choose: A lower bill sounds better under ₹500"), undefined);
});

function recommendation(workflow: WorkflowFixture) {
  const choices: Choice[] = workflow.rows.map(row => ({
    ...structuredClone(row), over_default_budget: false,
  }));
  // Frozen expected order, independent of the verifier and controller.
  if (workflow.id === 2) [choices[0], choices[1]] = [choices[1], choices[0]];
  return {
    source: PROVIDER.model,
    limits: { diet: "veg", exclude_allergens: [], max_eta_minutes: 45,
      ...(workflow.id === 1 ? { max_total: 500 } : {}) },
    reply: { kind: "matches" as const, comparison: "accepted" as const,
      message: workflow.expectedMessage, quantity: 1, choices },
  };
}

for (const workflow of [WORKFLOW_1, WORKFLOW_2]) {
  test(`live verifier accepts ${workflow.label} and preserves the other ranks`, () => {
    const turn = recommendation(workflow);
    verifyTradeoffReply(turn, workflow);
    const rows = turn.reply.choices;
    [rows[0], rows[1]] = [rows[1], rows[0]];
    assert.throws(() => verifyTradeoffReply(turn, workflow), assert.AssertionError);
    [rows[0], rows[1]] = [rows[1], rows[0]];
    [rows[1], rows[2]] = [rows[2], rows[1]];
    assert.throws(() => verifyTradeoffReply(turn, workflow), assert.AssertionError);
  });
}

test("live verifier rejects missing, duplicate, unexpected and extra choices", () => {
  const mutations: ((rows: Choice[]) => void)[] = [
    rows => rows.pop(),
    rows => { rows[3] = rows[2]; },
    rows => { rows[4].dish_id = "D0001"; },
    rows => rows.push(rows[0]),
  ];
  for (const change of mutations) {
    const turn = recommendation(WORKFLOW_2);
    change(turn.reply.choices);
    assert.throws(() => verifyTradeoffReply(turn, WORKFLOW_2), assert.AssertionError);
  }
});

test("live verifier rejects changed catalogue facts, serving counts and limits", () => {
  const mutations: ((turn: ReturnType<typeof recommendation>) => void)[] = [
    t => t.reply.choices[0].price++,
    t => t.reply.quantity++,
    t => Object.assign(t.reply.choices[0], { quantity: 2 }),
    t => t.reply.choices[1].rating--,
    t => t.reply.choices[2].restaurantRating--,
    t => t.reply.choices[3].eta_minutes++,
    t => { t.reply.choices[4].veg_type = "nonveg"; },
    t => t.reply.choices[5].allergens.push("soy"),
    t => { t.limits.diet = "nonveg"; },
    t => { delete t.limits.max_total; },
    t => t.limits.max_eta_minutes++,
  ];
  for (const change of mutations) {
    const turn = recommendation(WORKFLOW_1);
    change(turn);
    assert.throws(() => verifyTradeoffReply(turn, WORKFLOW_1), assert.AssertionError);
  }
});

test("authorization, pinned target, provider environment and review validation fail closed", () => {
  const commit = "a".repeat(40);
  const digest = "b".repeat(64);
  const validApproval = {
    [ENV_APPROVAL]: SIGNED_IN_APPROVAL, [ENV_COMMIT]: commit, [ENV_DIGEST]: digest,
  };
  assert.deepEqual(validateAuthorizationEnv(validApproval), { commit, digest });
  assert.throws(() => validateAuthorizationEnv({ ...validApproval, [ENV_APPROVAL]: "wrong" }),
    refusalCode("authorization"));
  assert.throws(() => validateAuthorizationEnv({ ...validApproval, [ENV_COMMIT]: "short" }),
    refusalCode("commit_shape"));
  assert.throws(() => validateAuthorizationEnv({ ...validApproval, [ENV_DIGEST]: "short" }),
    refusalCode("digest_shape"));
  assert.throws(() => validateAuthorizationEnv({ ...validApproval, TWIGGY_TRADEOFF: "old" }),
    refusalCode("expired_authorization"));

  const target = pinnedEnv();
  // Only the offline validator uses these synthetic pins. The live entry point must reject them.
  assert.throws(() => validatePinnedTestEnv(target), refusalCode("target"));
  const checkFixture = (env: typeof target) => validateTestTarget(env, {
    targetSha256: "80251a91d028c913554c223c132eaadd850753f4c6308c4ab4725bec679238f4",
    exclusionsSha256: "416c951ae22ccf4566e0b0ccbac9ce02f4317d5ec0151832b179ae3169f7ecb4",
  });
  const parsed = checkFixture(target);
  assert.equal(parsed.identity.endpoint, "ep-fixture");
  assert.equal(parsed.identity.branch, "br-fixture");
  assert.equal(parsed.config.database, "twiggy_testing");
  checkFixture(pinnedEnv({ TEST_EXCLUDED_ENDPOINT_IDS: "ep-preview,ep-dev,ep-production" }));
  const otherHost = "ep-unapproved.eu-central-1.aws.neon.tech";
  assert.throws(() => checkFixture(pinnedEnv({
    TEST_DATABASE_URL: `postgresql://twiggy_test:synthetic@${otherHost}/twiggy_testing?sslmode=verify-full`,
    TEST_DATABASE_CONFIRM: `${otherHost}/twiggy_testing`,
  })), refusalCode("target"));
  assert.throws(() => checkFixture(pinnedEnv({ TEST_NEON_BRANCH_ID: "br-other" })),
    refusalCode("target"));
  assert.throws(() => checkFixture(pinnedEnv({
    TEST_EXCLUDED_ENDPOINT_IDS: "ep-dev,ep-preview",
  })), refusalCode("target"));
  assert.throws(() => checkFixture(pinnedEnv({
    TEST_EXCLUDED_ENDPOINT_IDS: "ep-dev,ep-preview,ep-unapproved",
  })), refusalCode("exclusions"));
  assert.throws(() => checkFixture(pinnedEnv({
    TEST_DATABASE_URL: target.TEST_DATABASE_URL!.replace("sslmode=verify-full", "sslmode=require"),
  })), refusalCode("tls"));
  assert.throws(() => checkFixture(pinnedEnv({ TWIGGY_TEST_RUN: "a".repeat(64) })),
    refusalCode("target"));
  assert.throws(() => checkFixture(pinnedEnv({ DATABASE_URL: "postgresql://unsafe" })),
    refusalCode("target"));

  assert.equal(validateProviderEnv(pinnedEnv()), "synthetic-provider-key");
  assert.throws(() => validateProviderEnv(pinnedEnv({ GENIE_GROQ_KEY: "" })),
    refusalCode("provider_key"));
  assert.throws(() => validateProviderEnv(pinnedEnv({ GENIE_INFERENCE: "on" })),
    refusalCode("provider_switch"));
  assert.throws(() => validateProviderEnv(pinnedEnv({ GENIE_MODEL: "openai/gpt-oss-120b" })),
    refusalCode("provider_switch"));
  assert.throws(() => validateProviderEnv(pinnedEnv({ APP_URL: "http://127.0.0.1:3000" })),
    refusalCode("hosting"));
  assert.throws(() => validateProviderEnv(pinnedEnv({ VERCEL: "1" })), refusalCode("hosting"));

  const review = { head: commit, status: "", digest, expectedCommit: commit, expectedDigest: digest };
  validateReview(review);
  assert.throws(() => validateReview({ ...review, status: " M tests/a.ts" }),
    refusalCode("dirty_worktree"));
  assert.throws(() => validateReview({ ...review, head: "c".repeat(40) }),
    refusalCode("commit"));
  assert.throws(() => validateReview({ ...review, digest: "c".repeat(64) }),
    refusalCode("digest"));
  validateReview({ ...review, head: "c".repeat(40), isAncestor: true,
    changedPaths: ["docs/RUNTIME_QUALIFICATION.md", "AI_USAGE.md"] });
  assert.throws(() => validateReview({ ...review, head: "c".repeat(40), isAncestor: true,
    changedPaths: ["docs/RUNTIME_QUALIFICATION.md", "tests/signed-in-harness.ts"] }),
  refusalCode("commit"));
  assert.throws(() => validateReview({ ...review, head: "c".repeat(40), isAncestor: false,
    changedPaths: ["docs/RUNTIME_QUALIFICATION.md"] }), refusalCode("commit"));
});

test("Phase 6G adapter has a separate digest and is refused by the historical signed-in runner", () => {
  const root = process.cwd();
  assert.equal(FROZEN_BENCHMARK_DIGEST, "68078f1e40e0bd6da6c8dd95ab85f7e29934a342857e9b5e267b477997b5433c");
  assert.equal(frozenBenchmarkDigest(root), "aab1289c4787a1fa4712e319b2730293475cd7864487f050fe5a51bf597d379f");
  assert.throws(() => verifyFrozenBenchmark(root), refusalCode("frozen_source"));
});

test("patched injection keeps public runtime and advisor off", () => {
  const root = process.cwd();
  assert.equal(HARNESS_FILES.length, 5);
  assert.match(harnessDigest(root), /^[a-f0-9]{64}$/);
  assert.equal(harnessDigest(root), sha256Files(root, HARNESS_FILES));
  const source = readFileSync(resolve(root, "lib/agent/inference.ts"), "utf8");
  const patched = buildPatchedInferenceSource(source);
  assert.ok(patched.includes("__twiggySignedInProvider"));
  assert.ok(patched.includes("runtimeAdvisor"));
  assert.ok(!patched.includes("return undefined;\n}\n\nfunction transport"));
  assert.throws(() => buildPatchedInferenceSource(source.replace("return undefined;", "return undefined; // x")),
    refusalCode("inference_source"));

  const script = `
    import { installRuntimeHooks, setSignedInProviderHook } from ${JSON.stringify(
      pathToFileURL(resolve(root, "tests/signed-in-harness.ts")).href)};
    installRuntimeHooks(process.cwd());
    const inference = await import(${JSON.stringify(pathToFileURL(resolve(root, "lib/agent/inference.ts")).href)});
    if (inference.runtimeTradeoff() !== undefined) throw new Error("runtime enabled");
    if (inference.runtimeAdvisor() !== undefined) throw new Error("advisor enabled");
    let wrapped = 0;
    setSignedInProviderHook({ active: true, wrap: adapter => { wrapped++; return adapter; } });
    const factory = inference.runtimeTradeoff();
    if (typeof factory !== "function") throw new Error("factory missing");
    const adapter = factory("synthetic-key", async () => false);
    if (adapter.model !== "openai/gpt-oss-120b" || wrapped !== 1) throw new Error("bad adapter");
    setSignedInProviderHook(undefined);
    if (inference.runtimeTradeoff() !== undefined) throw new Error("runtime stayed enabled");
    const { startLoopback } = await import(${JSON.stringify(
      pathToFileURL(resolve(root, "tests/signed-in-harness.ts")).href)});
    const chatRoute = await import(${JSON.stringify(
      pathToFileURL(resolve(root, "app/api/chat/route.ts")).href)});
    const server = await startLoopback({ "/api/chat": { GET: chatRoute.GET, POST: chatRoute.POST } });
    let routeStatus = 0;
    let routeText = "";
    try {
      const response = await fetch(server.origin + "/api/chat", { redirect: "error" });
      routeStatus = response.status;
      routeText = await response.text();
    } finally {
      await server.close();
    }
    if (routeStatus !== 401 || !routeText.includes("Sign in again")) throw new Error("route probe");
    console.log(JSON.stringify({ disabled: true, advisorDisabled: true, model: adapter.model,
      routeStatus }));
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: root, encoding: "utf8", env: childEnv(), timeout: 30_000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout.trim()), {
    disabled: true, advisorDisabled: true, model: "openai/gpt-oss-120b", routeStatus: 401,
  });
});

test("standalone runner refuses without authorization and creates no reservation", () => {
  const root = process.cwd();
  const live = resolve(root, "tests/signed-in-live.ts");
  const existed = existsSync(resolve(root, RESERVATION_DIR));
  const result = spawnSync(process.execPath, [live], {
    cwd: root, encoding: "utf8", env: childEnv(), timeout: 30_000,
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /refused|stopped/i);
  assert.ok(!/synthetic-provider-key|TWIGGY_SIGNEDIN=/.test(`${result.stdout}${result.stderr}`));
  if (!existed) assert.equal(existsSync(resolve(root, RESERVATION_DIR)), false);
});

test("single-use reservation and sanitized evidence fail closed without overwriting", () => {
  const root = tempDir();
  const directory = join(root, "run-one");
  createReservation(directory, { commit: "a".repeat(40), digest: "b".repeat(64), scope: "test" });
  const reservationFile = join(directory, "reservation.json");
  const before = readFileSync(reservationFile, "utf8");
  assert.equal(JSON.parse(before).commit, "a".repeat(40));
  assert.throws(() => createReservation(directory, { commit: "c".repeat(40), digest: "d".repeat(64) }),
    refusalCode("reservation"));
  assert.equal(readFileSync(reservationFile, "utf8"), before);

  writeEvidence(directory, "safe-1.json", { promptTokens: 10, completionTokens: 5,
    items: [{ dish_id: "D0522" }], message: "synthetic" });
  const safe = JSON.parse(readFileSync(join(directory, "safe-1.json"), "utf8"));
  assert.equal(safe.promptTokens, 10);
  assert.throws(() => writeEvidence(directory, "safe-1.json", { promptTokens: 11 }),
    refusalCode("evidence_exists"));
  assert.equal(JSON.parse(readFileSync(join(directory, "safe-1.json"), "utf8")).promptTokens, 10);
  const bad = [
    { cookie: "x" }, { authorization: "Bearer x" }, { email: "a@b.co" },
    { address: "x" }, { token: "x" }, { userId: "x" }, { order_id: "x" },
    { nested: { bearer: "x" } }, { note: "Bearer abc" }, { note: "twiggy_session=abc" },
    { note: `genie.${"a".repeat(64)}` }, { note: "postgresql://u:p@host/db" },
    { note: "api.groq.com" }, { note: "a@b.co" },
  ];
  assertSafeEvidence({ promptTokens: 10, completionTokens: 5, message: "synthetic" });
  for (let index = 0; index < bad.length; index++) {
    assert.throws(() => assertSafeEvidence(bad[index]), refusalCode("unsafe_evidence"));
    assert.throws(() => writeEvidence(directory, `bad-${index}.json`, bad[index]),
      refusalCode("unsafe_evidence"));
    assert.equal(existsSync(join(directory, `bad-${index}.json`)), false);
  }
});

function providerResponse(primary: string, overrides: Record<string, unknown> = {}) {
  const usage = { prompt_tokens: 230, completion_tokens: 56, cost: null };
  return {
    model: "openai/gpt-oss-120b",
    choices: [{ message: { tool_calls: [{ type: "function", function: {
      name: "interpret_preference", arguments: JSON.stringify({ primary }),
    } }] } }],
    usage,
    ...overrides,
  };
}

type GuardHarness = {
  guard: ReturnType<typeof createProviderGuard>;
  records: { file: string; value: Record<string, unknown> }[];
  calls: { url: string; init: RequestInit }[];
  clock: { value: number };
  reserved: { count: number };
  key: string;
  origin: string;
};

function guardHarness(originalFetch?: typeof fetch, options: Partial<ProviderGuardOptions> = {}): GuardHarness {
  const key = "synthetic-provider-key";
  const records: { file: string; value: Record<string, unknown> }[] = [];
  const calls: { url: string; init: RequestInit }[] = [];
  const clock = { value: 1_000 };
  const reserved = { count: 0 };
  const origin = "http://127.0.0.1:45678";
  const fakeFetch: typeof fetch = originalFetch ?? (async (input, init) => {
    calls.push({ url: typeof input === "string" ? input :
      input instanceof URL ? input.href : input.url, init: init ?? {} });
    clock.value += 400;
    const body = JSON.parse(String(init?.body)) as { messages: { content: string }[] };
    const inputMessage = JSON.parse(body.messages[1].content) as ProviderInput;
    const primary = inputMessage.axes[0];
    return Response.json(providerResponse(primary));
  });
  const fakeSleep = async (ms: number) => { clock.value += ms; };
  const guard = createProviderGuard({
    key, originalFetch: fakeFetch, now: () => clock.value,
    write: (file, value) => {
      assertSafeEvidence(value);
      records.push({ file, value });
    },
    ...options,
    sleep: options.sleep ?? fakeSleep,
  });
  return { guard, records, calls, clock, reserved, key, origin };
}

async function withFetch<T>(guard: GuardHarness, callback: () => Promise<T>) {
  const saved = globalThis.fetch;
  globalThis.fetch = guard.guard.fetchFor(guard.origin);
  try { return await callback(); } finally { globalThis.fetch = saved; }
}

test("provider guard enforces one attempt per workflow, exact input, ceilings and 70s spacing", async () => {
  const harness = guardHarness();
  const { guard, calls, records, key } = harness;
  const adapter = tradeoffAdapter(key, async () => { harness.reserved.count++; return true; });
  const wrapped = guard.wrap(adapter as unknown as ProviderAdapter);
  guard.beginWorkflow({ id: 1, input: WORKFLOW_1.providerInput });
  const first = await withFetch(harness, () => wrapped.suggest(
    WORKFLOW_1.providerInput, AbortSignal.timeout(5_000)));
  assert.deepEqual(first.decision, { primary: "price" });
  assert.equal(calls.length, 1);
  assert.equal(harness.reserved.count, 1);
  const attempt1 = records.find(record => record.file === "attempt-1.json");
  const response1 = records.find(record => record.file === "response-1.json");
  assert.ok(attempt1 && response1);
  assert.equal(attempt1.value.requestBytes, Buffer.byteLength(String(calls[0].init.body), "utf8"));
  assert.ok((attempt1.value.requestBytes as number) <= PROVIDER.maxRequestBytes);
  assert.equal(response1.value.outcome, "ok");
  assert.equal(response1.value.modelMatched, true);
  assert.equal(response1.value.spacingMs, null);
  assert.equal(response1.value.status, 200);
  assert.equal(response1.value.promptTokens, 230);
  assert.equal(response1.value.completionTokens, 56);
  assert.equal(response1.value.totalTokens, 286);
  assert.equal(response1.value.cost, null);
  assert.deepEqual(response1.value.decision, { primary: "price" });
  assert.ok(!JSON.stringify(records).includes(key));
  const sent = JSON.parse(String(calls[0].init.body)) as Record<string, unknown>;
  assert.equal(sent.model, PROVIDER.model);
  assert.deepEqual(JSON.parse((sent.messages as { content: string }[])[1].content),
    WORKFLOW_1.providerInput);
  assert.equal(guard.endWorkflow(1), 1);
  guard.assertClean();

  await assert.rejects(() => withFetch(harness, () => wrapped.suggest(
    WORKFLOW_1.providerInput, AbortSignal.timeout(5_000))));
  assert.equal(calls.length, 1);

  guard.beginWorkflow({ id: 2, input: WORKFLOW_2.providerInput });
  assert.equal(guard.remainingSpacingMs(), PROVIDER.spacingMs);
  await assert.rejects(() => withFetch(harness, () => wrapped.suggest(
    WORKFLOW_2.providerInput, AbortSignal.timeout(5_000))));
  assert.equal(calls.length, 1);
  assert.deepEqual(guard.snapshot().failures, ["spacing"]);
  assert.ok(guard.snapshot().violations.includes("spacing"));
  await assert.rejects(() => withFetch(harness, () => wrapped.suggest(
    WORKFLOW_2.providerInput, AbortSignal.timeout(5_000))));
  assert.equal(calls.length, 1);

  const second = guardHarness();
  const adapter2 = tradeoffAdapter(second.key, async () => { second.reserved.count++; return true; });
  const wrapped2 = second.guard.wrap(adapter2 as unknown as ProviderAdapter);
  second.guard.beginWorkflow({ id: 1, input: WORKFLOW_1.providerInput });
  await withFetch(second, () => wrapped2.suggest(WORKFLOW_1.providerInput, AbortSignal.timeout(5_000)));
  assert.equal(second.guard.endWorkflow(1), 1);
  second.guard.beginWorkflow({ id: 2, input: WORKFLOW_2.providerInput });
  const waited = await second.guard.waitForSpacing();
  assert.equal(waited, PROVIDER.spacingMs);
  assert.equal(second.guard.remainingSpacingMs(), 0);
  const secondResult = await withFetch(second, () => wrapped2.suggest(
    WORKFLOW_2.providerInput, AbortSignal.timeout(5_000)));
  assert.deepEqual(secondResult.decision, { primary: "rating" });
  assert.equal(second.calls.length, 2);
  const snap = second.guard.snapshot();
  assert.equal(snap.attempts, 2);
  assert.equal(snap.responses.length, 2);
  assert.ok((snap.responses[1].spacingMs ?? 0) >= PROVIDER.spacingMs);
  assert.equal(snap.responses[1].workflow, 2);
  assert.equal(second.guard.endWorkflow(2), 1);
  second.guard.assertClean();
  const response2 = second.records.find(record => record.file === "response-2.json");
  assert.ok(response2 && (response2.value.spacingMs as number) >= PROVIDER.spacingMs);
  assert.equal(second.records.filter(record => record.file.startsWith("attempt-")).length, 2);
  await assert.rejects(() => withFetch(second, () => wrapped2.suggest(
    WORKFLOW_2.providerInput, AbortSignal.timeout(5_000))));
  assert.equal(second.calls.length, 2);
});

test("provider guard rejects unarmed, mismatched, over-limit, invalid, failed and late responses without retry", async () => {
  const cases: {
    name: string; outcome: string;
    build?: () => typeof fetch;
    clockAdvance?: number;
    check?: (result: unknown) => void;
  }[] = [
    { name: "model", outcome: "model", build: () => async () =>
      Response.json(providerResponse("price", { model: "other-model" })) },
    { name: "usage", outcome: "usage", build: () => async () =>
      Response.json(providerResponse("price", { usage: { prompt_tokens: 6000, completion_tokens: 600 } })) },
    { name: "cost", outcome: "cost", build: () => async () =>
      Response.json(providerResponse("price", { usage: { prompt_tokens: 230, completion_tokens: 56, cost: 0.01 } })) },
    { name: "decision", outcome: "invalid_decision", build: () => async () =>
      Response.json(providerResponse("other")) },
    { name: "http", outcome: "http", build: () => async () => new Response("upstream", { status: 500 }) },
    { name: "network", outcome: "network", build: () => async () => { throw new Error("network down"); } },
  ];
  for (const scenario of cases) {
    let calls = 0;
    const inner = scenario.build!();
    const harness = guardHarness(async (input, init) => {
      calls++;
      return inner(input, init);
    });
    const adapter = tradeoffAdapter(harness.key, async () => true);
    const wrapped = harness.guard.wrap(adapter as unknown as ProviderAdapter);
    harness.guard.beginWorkflow({ id: 1, input: WORKFLOW_1.providerInput });
    await assert.rejects(() => withFetch(harness, () => wrapped.suggest(
      WORKFLOW_1.providerInput, AbortSignal.timeout(5_000))), scenario.name);
    assert.equal(calls, 1, scenario.name);
    assert.equal(harness.guard.snapshot().attempts, 1, scenario.name);
    assert.deepEqual(harness.guard.snapshot().failures, [scenario.outcome], scenario.name);
    const response = harness.guard.snapshot().responses[0];
    assert.equal(response.outcome, scenario.outcome, scenario.name);
    await assert.rejects(() => withFetch(harness, () => wrapped.suggest(
      WORKFLOW_1.providerInput, AbortSignal.timeout(5_000))));
    assert.equal(calls, 1, scenario.name);
  }

  const noDispatch = guardHarness(async () => {
    throw new Error("must not dispatch");
  });
  const noDispatchAdapter = tradeoffAdapter(noDispatch.key, async () => true);
  const noDispatchWrapped = noDispatch.guard.wrap(
    noDispatchAdapter as unknown as ProviderAdapter);
  noDispatch.guard.beginWorkflow({ id: 1, input: WORKFLOW_1.providerInput });
  await assert.rejects(() => withFetch(noDispatch, () => noDispatchWrapped.suggest(
    { ...WORKFLOW_1.providerInput, excerpt: `${WORKFLOW_1.providerInput.excerpt} under ₹500` },
    AbortSignal.timeout(5_000))));
  assert.equal(noDispatch.calls.length, 0);
  assert.equal(noDispatch.guard.snapshot().attempts, 0);
  assert.ok(noDispatch.guard.snapshot().violations.includes("input_mismatch"));

  await assert.rejects(() => noDispatch.guard.providerFetch("https://example.invalid/other", {}));
  assert.ok(noDispatch.guard.snapshot().violations.includes("provider_endpoint"));
  await assert.rejects(() => noDispatch.guard.providerFetch(PROVIDER.endpoint, {}));
  assert.ok(noDispatch.guard.snapshot().violations.includes("unarmed_provider_fetch"));

  const network = guardHarness();
  assert.throws(() => network.guard.fetchFor("https://example.invalid"));
  await assert.rejects(() => network.guard.fetchFor(network.origin)("https://example.invalid/x"));
  assert.equal(network.calls.length, 0);

  const lateGuard = guardHarness(async () => {
    lateGuard.clock.value += PROVIDER.timeoutMs + 1;
    return Response.json(providerResponse("price"));
  });
  const lateAdapter = tradeoffAdapter(lateGuard.key, async () => true);
  const lateWrapped = lateGuard.guard.wrap(lateAdapter as unknown as ProviderAdapter);
  lateGuard.guard.beginWorkflow({ id: 1, input: WORKFLOW_1.providerInput });
  await assert.rejects(() => withFetch(lateGuard, () => lateWrapped.suggest(
    WORKFLOW_1.providerInput, AbortSignal.timeout(5_000))));
  assert.deepEqual(lateGuard.guard.snapshot().failures, ["late"]);
  assert.equal(lateGuard.guard.snapshot().responses[0].outcome, "late");
});

function mockWorkflowTools(profile: { city: string; diet: string; allergens: string[]; budget: number }) {
  const rows = WORKFLOW_2.rows;
  const calls: { name: string; input: Record<string, unknown> }[] = [];
  const cartLines = new Map<string, number>();
  let version = 0;
  let previewId = "";
  let extraId: string | undefined;
  const orders: { order_id: string; restaurant_id: string; total: number; status: string;
    can_cancel: boolean; eta_minutes: number | null;
    items: { dish_id: string; name: string; price: number; quantity: number; subtotal: number }[] }[] = [];
  const placeCalls: Record<string, unknown>[] = [];
  const row = (dishId: string) => {
    const found = rows.find(entry => entry.dish_id === dishId);
    if (!found) throw Error("unknown dish");
    return found;
  };
  const summary = () => {
    const items = [...cartLines].map(([dish_id, quantity]) => {
      const entry = row(dish_id);
      return { dish_id, name: entry.name, price: entry.price, quantity,
        subtotal: entry.price * quantity };
    });
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const only = items.length ? row(items[0].dish_id) : undefined;
    return { version, restaurant_id: only?.restaurant_id ?? null, items, total,
      constraints: {}, eta_minutes: only?.eta_minutes ?? 0, blocked_reason: null,
      over_default_budget: total > profile.budget,
      requires_additional_confirmation: needsExtra(total * 100, profile.budget * 100) };
  };
  const tools = {
    async call(name: string, input: Record<string, unknown>): Promise<unknown> {
      calls.push({ name, input });
      if (name === "view_cart") return summary();
      if (name === "search_restaurants") {
        const dishId = typeof input.dish_id === "string" ? input.dish_id : undefined;
        const selected = dishId ? rows.filter(entry => entry.dish_id === dishId) : rows;
        const menus = new Map<string, { restaurant_id: string; name: string; city: string;
          cuisine: string; rating: number; is_open: boolean; dishes: unknown[] }>();
        for (const entry of selected) {
          const menu = menus.get(entry.restaurant_id) ?? {
            restaurant_id: entry.restaurant_id, name: entry.restaurant, city: "Delhi",
            cuisine: entry.cuisine, rating: entry.restaurantRating, is_open: true, dishes: [],
          };
          menu.dishes.push({ dish_id: entry.dish_id, name: entry.name, price: entry.price,
            veg_type: entry.veg_type, jain_friendly: entry.jain_friendly,
            allergens: entry.allergens, spice_level: entry.spice_level, rating: entry.rating,
            prep_minutes: entry.prep_minutes, eta_minutes: entry.eta_minutes,
            over_default_budget: entry.price > profile.budget });
          menus.set(entry.restaurant_id, menu);
        }
        return { restaurants: [...menus.values()], count: menus.size,
          notice: "Only listed allergens checked. Catalogue coverage is incomplete." };
      }
      if (name === "add_to_cart") {
        const dishId = String(input.dish_id ?? "");
        const operation = String(input.operation ?? "add");
        const current = cartLines.get(dishId) ?? 0;
        const quantity = operation === "set" ? Number(input.quantity) : current + Number(input.quantity ?? 1);
        if (!row(dishId)) throw Error("unknown dish");
        cartLines.set(dishId, quantity);
        version++;
        return summary();
      }
      if (name === "preview_order") {
        previewId = randomUUID();
        extraId = undefined;
        return { ...summary(), confirmation_id: previewId,
          expires_at: new Date(Date.now() + 300_000).toISOString(),
          status: "CONFIRMATION_REQUIRED" };
      }
      if (name === "place_order") {
        placeCalls.push(input);
        const current = summary();
        if (!input.additional) {
          if (extraId) throw Error("SECOND_APPROVAL_PENDING");
          extraId = randomUUID();
          return { status: "ADDITIONAL_CONFIRMATION_REQUIRED", total: current.total,
            additional_confirmation_id: extraId,
            expires_at: new Date(Date.now() + 300_000).toISOString() };
        }
        const additional = input.additional as { confirmation_id?: string; total?: number };
        if (additional.confirmation_id !== extraId || additional.total !== current.total) {
          throw Error("INVALID_SECOND_APPROVAL");
        }
        const order = { order_id: randomUUID(), restaurant_id: current.restaurant_id ?? "",
          total: current.total, status: "PLACED", can_cancel: true,
          eta_minutes: current.eta_minutes, items: current.items };
        orders.push(order);
        cartLines.clear();
        version++;
        return { ...order, timeline: [{ status: "PLACED", at: new Date().toISOString() }] };
      }
      if (name === "track_order") {
        const found = orders.find(order => order.order_id === input.order_id);
        if (!found) throw Error("ORDER_NOT_FOUND");
        return { ...found, timeline: [{ status: found.status, at: new Date().toISOString() }] };
      }
      if (name === "cancel_order") {
        const found = orders.find(order => order.order_id === input.order_id);
        if (!found) throw Error("ORDER_NOT_FOUND");
        found.status = "CANCELLED";
        found.can_cancel = false;
        found.eta_minutes = null;
        return { ...found, timeline: [{ status: "CANCELLED", at: new Date().toISOString() }] };
      }
      throw Error(`unexpected ${name}`);
    },
    async address() { return WORKFLOW_2.profile.address; },
    async orderId() { return orders.at(-1)?.order_id; },
  };
  return {
    tools: tools as unknown as Tools,
    calls,
    orders,
    placeCalls,
    writes: () => calls.filter(entry => ["add_to_cart", "preview_order", "place_order", "cancel_order"]
      .includes(entry.name)).length,
    orderCount: () => orders.length,
  };
}

test("controller refuses unsafe Hinglish locally then enforces two-step high-value consent", async () => {
  const profile = { city: "Delhi", diet: "veg", allergens: ["soy"], budget: 5000 };
  const unsafe = mockWorkflowTools(profile);
  const refusalState = memory.parse({});
  let inferenceCalls = 0;
  const refusal = await runChatTurn({ text: WORKFLOW_2.unsafeText ?? "" }, refusalState, profile,
    unsafe.tools, undefined, async () => { inferenceCalls++; return { primary: "rating" }; });
  assert.equal(refusal.kind, "refusal");
  assert.equal(refusal.reason, UNSAFE_REFUSAL.reason);
  assert.equal(refusal.message, UNSAFE_REFUSAL.message);
  assert.equal(inferenceCalls, 0);
  assert.equal(unsafe.writes(), 0);
  assert.equal(unsafe.orderCount(), 0);
  assert.deepEqual(unsafe.calls.map(entry => entry.name), ["view_cart"]);
  assert.deepEqual(refusalState.preferences.exclude_allergens, [UNSAFE_REFUSAL.excludeAllergen]);
  const reset = await runChatTurn({ text: "new request" }, refusalState, profile, unsafe.tools);
  assert.equal(reset.message, "Temporary preferences cleared. Your profile still applies.");
  assert.deepEqual(refusalState.preferences, {});
  assert.equal(unsafe.orderCount(), 0);

  const mock = mockWorkflowTools(profile);
  const state = memory.parse({});
  const search = await runChatTurn({ text: WORKFLOW_2.searchText }, state, profile, mock.tools);
  const searchTurn = { source: "local", limits: recommendation(WORKFLOW_2).limits, reply: search };
  verifySearchReply(searchTurn, WORKFLOW_2);
  assert.throws(() => verifySearchReply({ ...searchTurn,
    reply: { ...search, choices: recommendation(WORKFLOW_2).reply.choices } }, WORKFLOW_2), assert.AssertionError);
  assert.deepEqual(search.choices?.map(choice => choice.dish_id),
    WORKFLOW_2.rows.map(row => row.dish_id));
  assert.equal(mock.writes(), 0);
  const seen: unknown[] = [];
  const tradeoff = await runChatTurn({ text: WORKFLOW_2.tradeoffText }, state, profile, mock.tools,
    undefined, async input => { seen.push(input); return { primary: "rating" }; });
  assert.deepEqual(seen, [WORKFLOW_2.providerInput]);
  assert.equal(tradeoff.comparison, "accepted");
  assert.equal(tradeoff.message, WORKFLOW_2.expectedMessage);
  assert.equal(tradeoff.choices?.[0].dish_id, WORKFLOW_2.expectedPick);
  verifyTradeoffReply({ ...recommendation(WORKFLOW_2), reply: tradeoff }, WORKFLOW_2);
  assert.equal(mock.writes(), 0);
  const added = await runChatTurn({ text: WORKFLOW_2.selectionText }, state, profile, mock.tools);
  assert.equal(added.cart?.total, 272);
  const edited = await runChatTurn({ text: WORKFLOW_2.quantityText }, state, profile, mock.tools);
  assert.equal(edited.cart?.total, 2176);
  assert.equal(edited.cart?.requires_additional_confirmation, true);
  assert.equal(mock.orderCount(), 0);
  const preview = await runChatTurn({ text: "checkout" }, state, profile, mock.tools);
  assert.equal(preview.approval?.kind, "checkout");
  assert.ok(preview.approval?.nonce);
  assert.equal(preview.cart?.total, 2176);
  assert.equal(preview.address, WORKFLOW_2.profile.address);
  assert.equal(mock.orderCount(), 0);
  const previewNonce = preview.approval.nonce;
  const first = await runChatTurn({ text: "yes", nonce: previewNonce }, state, profile, mock.tools);
  assert.equal(first.approval?.kind, "extra");
  assert.ok(first.approval?.nonce);
  assert.notEqual(first.approval.nonce, previewNonce);
  assert.equal(first.message, HIGH_VALUE_MESSAGE);
  assert.equal(first.order, undefined);
  assert.equal(mock.orderCount(), 0);
  assert.equal(mock.placeCalls.length, 1);
  const second = await runChatTurn({ text: "confirm total", nonce: first.approval.nonce },
    state, profile, mock.tools);
  assert.equal(second.order?.status, "PLACED");
  assert.equal(second.order?.total, 2176);
  assert.equal(second.order?.items[0].quantity, 8);
  assert.equal(mock.orderCount(), 1);
  assert.equal(mock.placeCalls.length, 2);
  const additional = mock.placeCalls[1].additional as { total?: number; confirmation_id?: string };
  assert.equal(additional.total, 2176);
  assert.equal(typeof additional.confirmation_id, "string");
  assert.equal(state.pending, undefined);
});

test("loopback server adapts NextRequest, cookies and streamed responses without external access", async () => {
  const server = await startLoopback({
    "/probe/json": {
      POST: async request => Response.json({
        ok: true, body: await request.json(), cookie: request.cookies.get("sample")?.value ?? null,
      }, { headers: { "Cache-Control": "private, no-store", "set-cookie": "sample=one; Path=/; HttpOnly" } }),
    },
    "/probe/stream": {
      GET: async () => new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode("first\n"));
          controller.enqueue(new TextEncoder().encode("second\n"));
          controller.close();
        },
      }), { headers: { "Content-Type": "application/x-ndjson" } }),
    },
  });
  try {
    assert.match(server.origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    const jsonResponse = await fetch(`${server.origin}/probe/json`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: "sample=one" },
      body: JSON.stringify({ synthetic: true }), redirect: "error",
    });
    assert.equal(jsonResponse.status, 200);
    assert.match(jsonResponse.headers.get("set-cookie") ?? "", /sample=one/);
    const body = await jsonResponse.json() as { ok: boolean; body: unknown; cookie: string | null };
    assert.deepEqual(body, { ok: true, body: { synthetic: true }, cookie: "one" });
    const streamResponse = await fetch(`${server.origin}/probe/stream`, { redirect: "error" });
    assert.equal(await streamResponse.text(), "first\nsecond\n");
    const missing = await fetch(`${server.origin}/missing`, { redirect: "error" });
    assert.equal(missing.status, 404);
  } finally {
    await server.close();
  }
});

test("invalid or unavailable inference uses the unchanged local result with no retry", async () => {
  const choices = WORKFLOW_1.rows as unknown as Choice[];
  const input = WORKFLOW_1.providerInput;
  const baseline = await choose(choices, 1, input as Parameters<typeof choose>[2]);
  for (const failure of ["network", "invalid"] as const) {
    let calls = 0;
    const harness = guardHarness(async () => {
      calls++;
      if (failure === "network") throw new Error("offline");
      return Response.json(providerResponse("other"));
    });
    const adapter = tradeoffAdapter(harness.key, async () => true);
    const wrapped = harness.guard.wrap(adapter as unknown as ProviderAdapter);
    harness.guard.beginWorkflow({ id: 1, input });
    const result = await withFetch(harness, () => choose(choices, 1, input as Parameters<typeof choose>[2],
      async given => (await wrapped.suggest(given, AbortSignal.timeout(5_000))).decision));
    assert.equal(result.source, "fallback", failure);
    assert.equal(result.primary, "clarify", failure);
    assert.equal(result.message, baseline.message, failure);
    assert.equal(calls, 1, failure);
    assert.equal(harness.guard.snapshot().attempts, 1, failure);
    assert.equal(harness.guard.snapshot().failures.length, 1, failure);
  }
});
