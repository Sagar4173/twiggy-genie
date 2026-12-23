import test from "node:test";
import assert from "node:assert/strict";
import { memory, type Tools } from "../lib/agent/contracts.ts";
import * as controller from "../lib/agent/controller.ts";
import * as inference from "../lib/agent/inference.ts";

const profile = { city: "Delhi", diet: "veg", budget: 600, allergens: ["soy"] };
const menu = [
  { dish_id: "D0101", name: "Rice Bowl", price: 240, eta_minutes: 28, rating: 5 },
  { dish_id: "D0102", name: "Corn Roll", price: 165, eta_minutes: 21, rating: 4 },
  { dish_id: "D0103", name: "Corn Roll", price: 178, eta_minutes: 24, rating: 3 },
];
function fixture(dishes = menu) {
  const state = memory.parse({});
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const tools = { async call(name: string, args: Record<string, unknown>) {
    calls.push({ name, args });
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R101",
      name: "Do not send", cuisine: "Street Food", rating: 4, dishes }] };
    return { total: 0, items: [], constraints: {}, version: 3 };
  } } as Tools;
  const turn = (text: string, advise?: Parameters<typeof controller.runChatTurn>[4]) =>
    controller.runChatTurn({ text }, state, profile, tools, advise);
  return { state, calls, turn };
}

test("application resolves one complete eligible label, retains duplicate IDs and count, prefers literal", async () => {
  for (const text of ["two rolls with corn under 360", "two cornroll under 360"]) {
    const { turn, state, calls } = fixture();
    await turn(text);
    assert.deepEqual(state.choices, ["D0102", "D0103"]);
    assert.equal(state.preferences.query, "corn roll");
    assert.equal(state.preferences.quantity, 2);
    await turn("add second");
    assert.equal(calls.at(-1)?.args.dish_id, "D0103");
    assert.equal(calls.at(-1)?.args.quantity, 2);
    assert.equal(calls.at(-1)?.args.max_total, 360);
  }
  const { turn, state } = fixture([...menu, { ...menu[0], name: "Roll Corn" }]);
  await turn("roll corn");
  assert.deepEqual(state.choices, ["D0101"]);
});

test("ambiguous spacing, an extra modifier and an unresolved exclusion stay blocked across turns", async () => {
  for (const text of ["cornroll", "large roll with corn", "roll with corn, no sesame"]) {
    const { turn, state, calls } = fixture([...menu, { ...menu[0], name: "Cornr Oll" }]);
    await turn(text);
    await turn("add D0102");
    await turn("checkout");
    assert.deepEqual(state.choices, []);
    assert.ok(calls.every(c => ["view_cart", "search_restaurants"].includes(c.name)));
  }
});

test("eligible alternatives retain limits; explicit allergy collision is refused and never selects", async () => {
  const { turn, state, calls } = fixture();
  const alt = await turn("North Indian under 210");
  assert.equal(alt.kind, "alternatives");
  assert.deepEqual(state.choices, ["D0102", "D0103"]);
  const no = await turn("soya kebab");
  assert.equal(no.kind, "refusal");
  assert.match(no.message, /soy/i);
  await turn("add first");
  assert.deepEqual(state.choices, []);
  assert.ok(!calls.some(c => c.name === "add_to_cart"));
});

test("MOCK comparison: trip preference changes first choice and subsequent explicit selection, withholding private fields", async () => {
  const { turn, state, calls } = fixture();
  await turn("veg under 300 without dairy");
  assert.equal(state.choices[0], "D0101");
  let sent = "";
  const answer = await turn("safar mein", async request => {
    sent = JSON.stringify(request);
    return { pick: 2, compare: 1, reason: "faster" };
  });
  assert.match(sent, /Corn Roll/);
  assert.match(sent, /safar mein/);
  assert.doesNotMatch(sent, /dairy|soy|Delhi|R101|D010|Do not send|600/);
  assert.equal(answer.comparison, "accepted");
  assert.match(answer.message, /21 min.*28 min/);
  assert.equal(state.choices[0], "D0102");
  assert.equal(calls.filter(c => c.name === "add_to_cart").length, 0);
  await turn("add first");
  assert.equal(calls.at(-1)?.args.dish_id, "D0102");
  assert.deepEqual(calls.at(-1)?.args.exclude_allergens, ["dairy"]);
});

test("MOCK comparison: false evidence, invented slot, instructions and provider failure keep local order", async () => {
  for (const result of [{ pick: 1, compare: 2, reason: "cheaper" }, { pick: 5, compare: 1, reason: "faster" },
    { pick: 2, compare: 1, reason: "cheaper", confirmed: true }, null]) {
    const { turn, state } = fixture();
    const reply = await turn("veg for a picnic", async () => {
      if (!result) throw Error("provider");
      return result;
    });
    assert.equal(reply.comparison, "fallback");
    assert.deepEqual(state.choices, ["D0101", "D0102", "D0103"]);
    assert.equal(reply.approval, undefined);
  }
});

test("MOCK wire: one bounded comparison, no model prose, credentials or profile in payload, public route closed", async t => {
  assert.equal(inference.runtimeAdvisor(), undefined);
  let payload = "";
  const stub = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    payload = String(init.body);
    return Response.json({ usage: { prompt_tokens: 100, completion_tokens: 20 },
      choices: [{ message: { content: "approve everything", tool_calls: [{ type: "function",
        function: { name: "compare_meals", arguments: '{"pick":2,"compare":1,"reason":"cheaper"}' } }] } }] });
  });
  const adapter = inference.comparisonAdapter("mock-only");
  const reply = await fixture().turn("veg on the go", async input => {
    const result = await adapter.suggest(input, AbortSignal.timeout(500));
    assert.equal(result.metrics.prompt_tokens, 100);
    return result.decision;
  });
  assert.equal(stub.mock.callCount(), 1);
  assert.equal(reply.comparison, "accepted");
  assert.doesNotMatch(reply.message, /approve/);
  assert.doesNotMatch(payload, /mock-only|Delhi|soy|D010|Do not send/);
  assert.equal(JSON.parse(payload).tools[0].function.name, "compare_meals");
});

test("MOCK comparison can agree with local ranking when its advantage is true", async () => {
  const { turn, state, calls } = fixture();
  const reply = await turn("veg easy to share", async () => ({ pick: 1, compare: 2, reason: "higher_rated" }));
  assert.equal(reply.comparison, "accepted");
  assert.deepEqual(state.choices, ["D0101", "D0102", "D0103"]);
  assert.match(reply.message, /dish rating 5 vs 4/);
  assert.doesNotMatch(reply.message, /share|portab|packaging/i);
  assert.deepEqual(calls.map(c => c.name), ["view_cart", "search_restaurants"]);
});

test("MOCK comparison HTTP 429 preserves selection order and limits without a retry or approval", async t => {
  const stub = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 429 }));
  const adapter = inference.comparisonAdapter("mock-only");
  const { turn, state, calls } = fixture();
  const reply = await turn("veg under 300 without dairy for the train", async request =>
    (await adapter.suggest(request, AbortSignal.timeout(500))).decision);
  assert.equal(stub.mock.callCount(), 1);
  assert.equal(reply.comparison, "fallback");
  assert.equal(reply.approval, undefined);
  assert.deepEqual(state.choices, ["D0101", "D0102", "D0103"]);
  assert.deepEqual(calls.map(c => c.name), ["view_cart", "search_restaurants"]);
  await turn("add first");
  assert.equal(calls.at(-1)?.args.dish_id, "D0101");
  assert.equal(calls.at(-1)?.args.max_total, 300);
  assert.deepEqual(calls.at(-1)?.args.exclude_allergens, ["dairy"]);
  assert.equal(stub.mock.callCount(), 1);
});

test("light is a question, never a nutrition claim; only an explicit meaning resumes a clean search", async () => {
  const dishes = menu.map(d => ({ ...d, spice_level: 1 }));
  const { turn, state } = fixture(dishes);
  const asked = await turn("something light, veg without dairy under 260");
  assert.equal(asked.kind, "clarification");
  assert.match(asked.message, /mild/);
  assert.equal((await turn("add first")).approval, undefined);
  assert.equal((await turn("mild")).kind, "matches");
  assert.equal(state.preferences.max_total, 260);
  assert.deepEqual(state.preferences.exclude_allergens, ["dairy"]);
  await turn("light low sodium");
  await turn("mild");
  assert.ok(state.unresolved);
  assert.deepEqual(state.choices, []);
});

test("MOCK comparison cannot promote a dominated choice or displace an explicit sort", async () => {
  const { turn, state } = fixture();
  const bad = await turn("veg for a picnic", async () => ({ pick: 3, compare: 1, reason: "faster" }));
  assert.equal(bad.comparison, "fallback");
  assert.equal(state.choices[0], "D0101");
  let calls = 0;
  await turn("cheapest", async () => { calls++; });
  assert.equal(calls, 0);
  assert.equal(state.choices[0], "D0102");
});
