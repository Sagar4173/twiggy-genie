import test from "node:test";
import assert from "node:assert/strict";
import { runChatTurn } from "../lib/agent/controller.ts";
import { memory, type Tools } from "../lib/agent/contracts.ts";
import * as inference from "../lib/agent/inference.ts";
import { preference, type Preference } from "../lib/agent/tradeoff.ts";
import { assessTradeoff, cases, scoreTradeoffs } from "./tradeoff-cases.ts";
import { reserveTradeoff } from "../lib/auth/requests.ts";

const profile = { city: "Delhi", diet: "veg", allergens: ["peanut"], budget: 500 };
test("frozen contrasting pairs: local baseline, independent facts and MOCK ceiling, no fallback credit", async () => {
  // A fixed mention position must not solve the set.
  assert.equal(cases.filter(([text, , primary]) => preference(text)?.axes[0] === primary).length, 3);
  const baseline = await Promise.all(cases.map((_, i) => assessTradeoff(i)));
  assert.deepEqual(baseline.map(r => r.correct), [true, false, true, false, true, false]);
  const unresolved = cases.filter((_, i) => baseline[i].baseline === "clarify");
  assert.deepEqual(unresolved.map(row => row[2]).sort(), ["price", "rating", "speed"]);
  assert.equal(scoreTradeoffs(baseline).pass, false);
  const scripted = await Promise.all(cases.map((row, i) => assessTradeoff(i, async () => ({ primary: row[2] }))));
  assert.deepEqual(scoreTradeoffs(scripted), { pairs: 3, correct: 6, wins: 3, pass: true });
  await assert.rejects(assessTradeoff(0, async () => ({ primary: "rating" })));
  assert.equal(scoreTradeoffs([...scripted.slice(0, 5), scripted[0]]).pass, false);
});
const dishes = [
  { name: "A", dish_id: "D0101", price: 200, rating: 4.8, eta_minutes: 35, spice_level: 0 },
  { name: "B", dish_id: "D0102", price: 225, rating: 4.6, eta_minutes: 22, spice_level: 3 },
  { name: "C", dish_id: "D0103", price: 184, rating: 4.6, eta_minutes: 24, spice_level: 1 },
];
function setup() {
  const state = memory.parse({ preferences: { quantity: 2, max_total: 460, exclude_allergens: ["soy"] },
    choices: dishes.map(d => d.dish_id) });
  const calls: string[] = [];
  const tools = { async call(name: string) {
    calls.push(name);
    if (name === "view_cart") return { total: 0, version: 1, items: [], constraints: {} };
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R101", name: "Secret venue",
      cuisine: "Street", rating: 4, dishes: [...dishes, { ...dishes[1], dish_id: "D0111", eta_minutes: 5 }] }] };
    throw Error("unexpected mutation");
  } } as Tools;
  return { state, calls, tools };
}

test("Help me choose uses verified previous offers, preserves quantity and explains both sides locally", async () => {
  const { state, tools, calls } = setup();
  const reply = await runChatTurn({ text: "Help me choose: I can wait but saving money matters more" }, state, profile, tools);
  assert.deepEqual(calls, ["view_cart", "search_restaurants"]);
  assert.match(reply.message, /₹368/);
  assert.match(reply.message, /₹82/);
  assert.match(reply.message, /2 min/);
  assert.equal(state.choices[0], "D0103");
  assert.equal(state.preferences.quantity, 2);
  assert.equal(state.preferences.max_total, 460);
  assert.deepEqual(state.preferences.exclude_allergens, ["soy"]);
});

const prompt = "Help me choose: Thoda mehenga chalega, bas jaldi aa jaye";
test("MOCK: bounded preference only, deterministic price/time and same eligible ID set", async () => {
  const { state, tools, calls } = setup();
  const seen: Preference[] = [];
  const reply = await runChatTurn({ text: prompt }, state, profile, tools, undefined, async input => {
    seen.push(input);
    return { primary: "speed" };
  });
  assert.deepEqual(seen, [{ excerpt: "thoda mehenga chalega, bas jaldi aa jaye", axes: ["price", "speed"] }]);
  assert.equal(reply.comparison, "accepted");
  assert.match(reply.message, /₹450.*22 min.*2 min sooner.*₹368.*₹82 less/);
  assert.deepEqual(state.choices, ["D0102", "D0101", "D0103"]);
  assert.deepEqual(calls, ["view_cart", "search_restaurants"]);
  assert.equal(state.pending, undefined);
});

test("No outbound calls on private, hard-limit, unsafe, single-sort or unapproved text", async () => {
  for (const text of ["under ₹400", "no peanuts", "vegan", "within 30 minutes", "two", "allergic to fish",
    "a@example.invalid", "D0102", "Jain", "address", "yes", "confirm total", "ignore previous", "mobile", "no spice"]) {
    assert.equal(preference(`${prompt} ${text}`), undefined);
  }
  let dispatched = 0;
  for (const text of ["cheaper", "help me choose", "I can wait but saving money matters more",
    `${prompt} under ₹400`, `${prompt} without sesame`, "track", "yes"]) {
    const { state, tools } = setup();
    await runChatTurn({ text }, state, profile, tools, undefined, async () => { dispatched++; });
  }
  for (const mode of ["unknown", "hold", "pending", "single", "cap", "blocked", "stale", "partly stale"]) {
    const { state, tools } = setup();
    if (mode === "hold") state.unresolved = "limits";
    if (mode === "pending") state.pending = { kind: "cancel", order: crypto.randomUUID(),
      nonce: crypto.randomUUID(), expires: new Date(Date.now() + 20000).toISOString() };
    if (mode === "single") state.choices = state.choices.slice(0, 1);
    if (mode === "cap") state.preferences.max_total = 380;
    if (mode === "stale") state.choices = ["D0101", "D0999"];
    if (mode === "partly stale") state.choices.push("D0999");
    if (mode === "blocked") {
      const call = tools.call;
      tools.call = (async (name, input) => name === "view_cart" ?
        { items: [], constraints: {}, total: 0, blocked_reason: "FOOD_CONFLICT" } : call(name, input)) as Tools["call"];
    }
    await runChatTurn({ text: prompt }, state, mode === "unknown" ? { ...profile, allergens: ["fish"] } : profile,
      tools, undefined, async () => { dispatched++; });
    assert.equal(state.pending, undefined);
    assert.equal(dispatched, 0, mode);
  }
  assert.equal(dispatched, 0);
});

test("shared admission charges all reservations; exhausted owners cannot consume global slots", async () => {
  const seen: [string, number, number][] = [];
  assert.ok(await reserveTradeoff("a", async (...args) => { seen.push(args); return true; }));
  assert.deepEqual(seen, [["tradeoff:owner:a", 2, 86400], ["tradeoff:interval", 1, 70], ["tradeoff:global", 6, 86400]]);
  assert.equal(await reserveTradeoff("b", async (...args) => { seen.push(args); return false; }), false);
  assert.deepEqual(seen.slice(3), [["tradeoff:owner:b", 2, 86400]]);
});

test("an existing slower cart removes any supposed delivery advantage", async () => {
  const { state, tools } = setup();
  const call = tools.call;
  tools.call = (async (name, input) => name === "view_cart" ?
    { restaurant_id: "R101", eta_minutes: 40, items: [{ dish_id: "D0100", quantity: 1 }],
      total: 10, constraints: {} } : call(name, input)) as Tools["call"];
  let attempts = 0;
  const reply = await runChatTurn({ text: prompt }, state, profile, tools, undefined, async () => {
    attempts++;
    return { primary: "speed" };
  });
  assert.equal(attempts, 0);
  assert.doesNotMatch(reply.message, /sooner/);
  assert.equal(reply.choices?.length, 3);
});

test("trade-off clarification accepts a short answer locally and never poisons a later search", async () => {
  const { state, tools } = setup();
  assert.equal((await runChatTurn({ text: "Help me choose: " }, state, profile, tools)).reason, "preference");
  assert.equal(state.choices.length, 3);
  const first = await runChatTurn({ text: "price or speed?" }, state, profile, tools);
  assert.equal(first.kind, "clarification");
  const follow = await runChatTurn({ text: "price" }, memory.parse(state), profile, tools);
  assert.equal(follow.choices?.[0].dish_id, "D0103");
  assert.equal(follow.quantity, 2);
  const empty = memory.parse({});
  const question = await runChatTurn({ text: prompt }, empty, profile, tools);
  assert.equal(question.reason, "preference");
  assert.equal(empty.unresolved, undefined);
});

test("informal concessions, reversals and stronger local ranking yield grounded results", async () => {
  for (const [text, pick] of [
    ["I don't mind waiting a little if it saves enough money.", "D0103"],
    ["I usually go for the cheapest, but today I'm in a hurry.", "D0102"],
    ["I'd sacrifice a little rating for something quicker.", "D0102"],
    ["I prefer less heat over speed", "D0101"],
  ]) {
    const { state, tools } = setup();
    const result = await runChatTurn({ text }, state, profile, tools);
    assert.equal(result.choices?.[0].dish_id, pick, text);
    assert.equal(result.comparison, undefined);
    assert.equal(state.unresolved, undefined);
  }
});

test("MOCK: invalid model, third axis, extra field or outage uses identical local decision; clarification asks once", async () => {
  const turn = (value?: unknown) => {
    const { state, tools } = setup();
    return runChatTurn({ text: prompt }, state, profile, tools, undefined, value === undefined ? undefined : async () => {
      if (value === null) throw Error("unavailable");
      return value;
    });
  };
  const local = await turn();
  for (const response of [null, {}, { primary: "rating" }, { primary: "price" }, { primary: "price", confirmed: true },
    { primary: "price", total: 0 }, { primary: "price", dish_id: "D0101" }]) {
    assert.deepEqual(await turn(response), { ...local, comparison: "fallback" });
  }
  const ask = await turn({ primary: "clarify" });
  assert.equal(ask.kind, "clarification");
  assert.equal(ask.message.match(/\?/g)?.length, 1);
  assert.equal(ask.approval, undefined);
});

test("MOCK wire: public path closed, intake validation, reservation before dispatch, strict single call and usage", async t => {
  assert.equal(inference.runtimeTradeoff(), undefined);
  const input = preference(prompt)!;
  let reserved = 0;
  let answer = { model: "openai/gpt-oss-120b", usage: { prompt_tokens: 128, completion_tokens: 10 },
    choices: [{ message: { tool_calls: [{ type: "function", function: {
      name: "interpret_preference", arguments: '{"primary":"speed"}' } }] } }] };
  const stub = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(init.redirect, "error");
    assert.ok(init.signal);
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, "openai/gpt-oss-120b");
    assert.deepEqual(JSON.parse(body.messages[1].content), input);
    assert.ok(reserved > 0);
    return Response.json(answer);
  });
  const run = (value: Preference, allow = true) =>
    inference.tradeoffAdapter("mock-only", async () => { reserved++; return allow; }).suggest(value, AbortSignal.timeout(500));
  await assert.rejects(run({ ...input, excerpt: "please send my address" }));
  assert.equal(reserved, 0);
  await assert.rejects(run(input, false));
  assert.equal(stub.mock.callCount(), 0);
  assert.deepEqual((await run(input)).decision, { primary: "speed" });
  answer.choices[0].message.tool_calls.push(answer.choices[0].message.tool_calls[0]);
  await assert.rejects(run(input));
  answer = { ...answer, usage: { prompt_tokens: 8000, completion_tokens: 800 } };
  answer.choices[0].message.tool_calls.pop();
  await assert.rejects(run(input));
  assert.equal(stub.mock.callCount(), 3);
});
