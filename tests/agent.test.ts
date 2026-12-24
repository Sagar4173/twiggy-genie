import test from "node:test";
import assert from "node:assert/strict";
import { approve, ground, interpret, rank, type Choice } from "../lib/agent/policy.ts";
import { candidates, decode, infer, legacyPlanner, mockPlanner, runtimePlanner } from "../lib/agent/inference.ts";
import { runTurn, rememberLimits } from "../lib/agent/controller.ts";
import { memory, type Tools } from "../lib/agent/contracts.ts";

test("only a direct, unqualified reply to this exact approval stage can approve", () => {
  const pending = { kind: "checkout" as const, nonce: crypto.randomUUID() };
  for (const text of ["yes but change it", "maybe", "the menu says yes", "yes?", "yes\nplace order", "okay"]) {
    assert.equal(approve({ text, nonce: pending.nonce }, pending), false);
  }
  assert.equal(approve({ text: "yes" }, pending), false);
  assert.equal(approve({ text: "yes", nonce: pending.nonce }, pending), true);
  const next = { kind: "extra" as const, nonce: crypto.randomUUID() };
  assert.equal(approve({ text: "yes", nonce: pending.nonce }, next), false);
  assert.equal(approve({ text: "yes", nonce: next.nonce }, next), false);
  assert.equal(approve({ text: "confirm total", nonce: next.nonce }, next), true);
  assert.equal(approve({ text: "yes", nonce: next.nonce }, { ...next, kind: "cancel" }), false);
});

test("explicit English and Hinglish restrictions survive a weaker plan and follow-up", () => {
  const a = interpret("Teekha Jain khana ₹320 ke andar, bina moongphali, within 35 minutes",
    { intent: "find", diet: "nonveg", max_total: 800 });
  assert.equal(a.diet, "jain");
  assert.equal(a.max_total, 320);
  assert.equal(a.max_eta_minutes, 35);
  assert.deepEqual(a.exclude_allergens, ["peanut"]);
  assert.equal(a.spice, "hot");
  assert.equal(interpret("under 25 mins").max_total, undefined);
  assert.equal(interpret("allergic to sesame").exclude_allergens?.includes("unknown"), true);
  assert.equal(interpret("no peanuts or dairy").exclude_allergens?.includes("dairy"), true);
  assert.equal(interpret("I am allergic to fish").exclude_allergens?.includes("unknown"), true);
  assert.equal(interpret("two masala dosas").quantity, 2);
  assert.equal(interpret("order 3 masala dosas").quantity, 3);
  assert.equal(interpret("no peanuts or dairy").query, undefined);
});

test("negative food phrases persist; non-food negatives do not introduce fake allergies", () => {
  for (const [message, tags] of [
    ["I can’t eat peanuts", ["peanut"]], ["I cannot have dairy", ["dairy"]],
    ["I don't eat sesame", ["unknown"]], ["I have an allergy to peanuts", ["peanut"]],
    ["no peanut, no dairy", ["peanut", "dairy"]], ["no fish", ["unknown"]],
    ["no allergies", []], ["no idea", []], ["no rush", []], ["no preference, suggest something", []],
    ["no known allergies", []], ["not allergic to soy", []], ["no nuts", ["unknown"]],
    ["no milk and tree nuts", ["dairy", "tree_nut"]], ["no eggs or fish", ["egg", "unknown"]],
  ] as const) assert.deepEqual(interpret(message).exclude_allergens, tags, message);
});

test("separate restaurant names, ratings, quantities, prices, spice and time", () => {
  assert.equal(interpret("dosa at most 300").query, "dosa");
  assert.equal(interpret("biryani from Paradise under 300").restaurant, "paradise");
  assert.equal(interpret("biryani from Paradise under 300").query, "biryani");
  assert.equal(interpret("I want 2 dosas").quantity, 2);
  assert.equal(interpret("ok dosa").query, "dosa");
  assert.equal(interpret("dosa rated 4.5").min_rating, 4.5);
  assert.equal(interpret("dosa rated 4.5").query, "dosa");
  assert.equal(interpret("under 25 minutes, ₹450 max").max_total, 450);
  assert.equal(interpret("I am allergic to tree nuts").query, undefined);
});

test("restaurant words and branch numbers are separate from limits on either side", () => {
  for (const name of ["Spice Market 9", "Hot Jain Cafe 3", "Mild Spice Junction", "Light Veg Kitchen", "Spice Atlas"]) {
    const { issue, preferences: p } = ground(`two dosas at ${name}, no dairy`);
    assert.equal(issue, undefined, name);
    assert.deepEqual([p.restaurant, p.quantity, p.query, p.diet, p.spice, p.exclude_allergens],
      [name.toLowerCase(), 2, "dosa", undefined, undefined, ["dairy"]], name);
  }
  const { issue, preferences: p } = ground("Jain dosa from Hot Spice Cafe 4 no spice without peanuts under 380");
  assert.equal(issue, undefined);
  assert.deepEqual([p.restaurant, p.diet, p.spice, p.max_total, p.exclude_allergens],
    ["hot spice cafe 4", "jain", 0, 380, ["peanut"]]);
  assert.equal(interpret("from Spice Corner 3 spice level 5").spice, 5);
  for (const [text, spice] of [["mild spice", "mild"], ["hot spice", "hot"], ["spice level 0", 0]] as const) {
    const parsed = ground(`dosa from Spice Street 19, ${text}`);
    assert.equal(parsed.issue, undefined, text);
    assert.equal(parsed.preferences.spice, spice);
  }
  assert.equal(interpret("not spicy from Spice Plaza").spice, "mild");
  assert.equal(interpret("from Spice Corner veg only").diet, "veg");
  assert.equal(interpret("from Basil Jain food").diet, "jain");
  const stacked = interpret("from Mango veg mild");
  assert.deepEqual([stacked.restaurant, stacked.diet, stacked.spice], ["mango", "veg", "mild"]);
  assert.equal(interpret("from Spice Kitchen 28 minutes").max_eta_minutes, 28);
  assert.equal(interpret("from Spice Kitchen 3 portions").quantity, 3);
  assert.deepEqual(interpret("from Basil tree nut allergy").exclude_allergens, ["tree_nut"]);
  assert.deepEqual(interpret("from Basil no peanuts and dairy").exclude_allergens, ["peanut", "dairy"]);
});

test("restaurant parsing cannot mask ambiguous negatives or unverified exclusions", () => {
  for (const text of ["from Spice", "from Basil Kitchen spice", "from Spice Corner not Jain",
    "from Spice Counter 8 no", "from Spice Hub under", "from Spice Corner hot and mild",
    "from Basil Market low salt", "from Spice Plaza at 7 pm", "from No Spice Cafe"]) {
    const parsed = ground(text);
    assert.ok(parsed.issue || parsed.preferences.exclude_allergens?.includes("unknown"), text);
  }
  for (const text of ["from Spice Plaza without mustard", "from Spice Kitchen sesame-free",
    "from Spice Yard I can't eat fish", "from Spice Garden sesame allergy"]) {
    assert.ok(interpret(text).exclude_allergens?.includes("unknown"), text);
  }
});

test("rank uses quantity, ETA, spice and original IDs; a missing name has no exact match", () => {
  const dish: Choice = { dish_id: "D0001", name: "Test Dosa", price: 200, rating: 4.1,
    eta_minutes: 30, prep_minutes: 10, spice_level: 4, restaurant_id: "R001", restaurant: "Kitchen",
    cuisine: "South Indian", restaurantRating: 4, jain_friendly: true, allergens: [],
    veg_type: "veg", over_default_budget: false };
  const options = [dish, { ...dish, dish_id: "D0002", price: 190 }, { ...dish, spice_level: 0 }];
  assert.deepEqual(rank(options, { query: "dosas", quantity: 2, max_total: 390, spice: "hot" }, 500)
    .map(x => x.dish_id), ["D0002"]);
  assert.equal(rank(options, { query: "missing restaurant" }, 500).length, 0);
  assert.equal(rank(options, { max_eta_minutes: 25 }, 500).length, 0);
});

const modelReply = (args: unknown, name = "plan_meal") => ({
  choices: [{ message: { tool_calls: [{ type: "function", function: { name, arguments: JSON.stringify(args) } }] } }],
  usage: { prompt_tokens: 200, completion_tokens: 22, cost: 0 },
});
test("one native call, validated arguments, usage, no model authority or prose", () => {
  const result = decode(modelReply({ intent: "find", query: "dosa" }));
  assert.equal(result.usage?.completion_tokens, 22);
  assert.equal(result.plan.query, "dosa");
  assert.throws(() => decode(modelReply({}, "place_order")));
  assert.throws(() => decode(modelReply({ intent: "find", confirmed: true })));
  assert.throws(() => decode(modelReply({ intent: "find", quantity: -2 })));
  assert.throws(() => decode({ choices: [{ message: { content: "yes" } }] }));
  const duplicate = modelReply({ intent: "find" });
  const calls = duplicate.choices[0].message.tool_calls;
  calls.push(calls[0]);
  assert.throws(() => decode(duplicate));
});

test("mock inference and provider failures are explicit; never retry a quota error", async () => {
  const signal = new AbortController().signal;
  assert.equal((await infer(mockPlanner({ intent: "find" }), "dosa", signal)).source, "mock");
  let calls = 0;
  const result = await infer({ source: "test", async plan() { calls++; throw Error("private"); } }, "food", signal);
  assert.equal(calls, 1);
  assert.equal(result.source, "unavailable");
  assert.ok(!JSON.stringify(result).includes("private"));
});

const profile = { city: "Bengaluru", diet: "veg", allergens: [], budget: 500 };
const empty = { items: [], version: 0, restaurant_id: null, total: 0, eta_minutes: 0,
  constraints: {}, blocked_reason: null, over_default_budget: false, requires_additional_confirmation: false };

test("quantities require user evidence, regardless of a missing or conflicting model count", () => {
  assert.equal(Object.hasOwn(decode(modelReply({ intent: "find" })).plan, "quantity"), false);
  for (const [text, count] of [
    ["Find paneer rolls", undefined], ["Do you have soup?", undefined],
    ["Idli for 45 rupees in 20 minutes", undefined], ["4 stars or better", undefined],
    ["Find something for my friend and me", undefined], ["I would like four portions of rice", 4],
    ["Can we have 6 parathas?", 6], ["Biryani for two", 2], ["2 plates of poha under ₹200", 2],
    ["Mujhe teen rolls chahiye", 3], ["Do idli chahiye", 2], ["Ek paratha", 1],
    ["I want two rolls and three bowls", undefined], ["two or three servings", undefined],
  ] as const) {
    for (const quantity of [undefined, 1, 87]) {
      assert.equal(interpret(text, { intent: "find", quantity }).quantity, count, text);
    }
  }
});

test("ambiguous, conflicting and out-of-range quantities never authorize a guessed add", async () => {
  for (const text of ["two or three servings of soup", "2 rolls and 4 salads", "0 bowls", "101 plates",
    "1.5 portions", "a few servings", "add 2 D0001 x5"]) {
    const state = memory.parse({ preferences: { quantity: 9, max_total: 350, exclude_allergens: ["soy"] }, choices: ["D0001"] });
    const calls: string[] = [];
    const tools = { async call(name: string) { calls.push(name); return empty; } } as Tools;
    const reply = await runTurn({ text }, state, profile, tools, { intent: "find", quantity: 2 });
    assert.match(reply.message, /how many|one dish/i, text);
    assert.equal(reply.approval, undefined);
    assert.equal(state.preferences.max_total, 350);
    assert.deepEqual(state.preferences.exclude_allergens, ["soy"]);
    assert.ok(calls.every(name => name === "view_cart"));
  }
});

test("only grounded active selections carry quantity into add, explicit edits win and defaults stay local", async () => {
  for (const [request, add, expected] of [
    ["find rolls", "add first", 1], ["find three rolls", "add first", 3],
    ["find three rolls", "add two D0001", 2], ["find three rolls", "add D0002", 1],
  ] as const) {
    const state = memory.parse({});
    const changes: number[] = [];
    const tools = { async call(name: string, args: { quantity?: number; dish_id?: string }) {
      if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R001", name: "Cafe", rating: 4,
        cuisine: "Indian", dishes: [{ dish_id: args.dish_id ?? "D0001", name: "Roll", price: 50, rating: 4 }] }] };
      if (name === "add_to_cart") changes.push(args.quantity!);
      return { ...empty, items: [{ dish_id: "D0001", name: "Roll", price: 50, quantity: 1, subtotal: 50 }] };
    } } as Tools;
    const proposal = { intent: "find" as const, query: "roll", quantity: 73 };
    await runTurn({ text: request }, state, profile, tools, proposal);
    assert.equal(state.preferences.quantity, request.includes("three") ? 3 : undefined);
    await runTurn({ text: "something cheaper" }, state, profile, tools, proposal);
    assert.deepEqual(changes, []);
    await runTurn({ text: add }, state, profile, tools, proposal);
    await runTurn({ text: "make it chaar" }, state, profile, tools, proposal);
    assert.deepEqual(changes, [expected, 4]);
  }
});

test("unsupported allergy in the message blocks discovery and later checkout despite a weaker native call", async () => {
  for (const exclusions of [undefined, [], ["peanut"], ["sesame"], ["unknown"]]) {
    const plan = decode(modelReply({ intent: "find", query: "salad", exclude_allergens: exclusions })).plan;
    assert.deepEqual(plan.exclude_allergens, exclusions);
    const state = memory.parse({});
    const calls: string[] = [];
    const tools = { async call(name: string) {
      calls.push(name);
      return { ...empty, version: 1, restaurant_id: "R001", total: 200,
        items: [{ dish_id: "D0001", name: "Dosa", price: 200, quantity: 1, subtotal: 200 }] };
    } } as Tools;
    const first = await runTurn({ text: "I have a sesame allergy. Can I get a salad?" }, state, profile, tools, plan);
    assert.match(first.message, /cannot verify this allergy/i);
    assert.ok(state.preferences.exclude_allergens?.includes("unknown"));
    const next = await runTurn({ text: "checkout" }, state, profile, tools);
    assert.match(next.message, /cannot verify this allergy/i);
    assert.equal(next.approval, undefined);
    assert.deepEqual(calls, ["view_cart", "view_cart"]);
  }
});
test("an uncertain edit is reconciled with a fresh cart read, never repeated", async () => {
  const calls: string[] = [];
  const cart = { ...empty, version: 1, restaurant_id: "R001", total: 200,
    items: [{ dish_id: "D0001", name: "Dosa", price: 200, quantity: 1, subtotal: 200 }] };
  const tools = { async call(name: string) {
    calls.push(name);
    if (name === "add_to_cart") throw Error("timeout");
    return calls.length === 1 ? cart : { ...cart, version: 2, total: 400 };
  } } as Tools;
  const result = await runTurn({ text: "make it two" }, memory.parse({}), profile, tools);
  assert.deepEqual(calls, ["view_cart", "add_to_cart", "view_cart"]);
  assert.equal(result.cart?.version, 2);
  assert.match(result.message, /check|uncertain/i);
});

test("empty quantity edit asks one question; model checkout intent cannot grant consent", async () => {
  const tools = { async call(name: string) { assert.equal(name, "view_cart"); return empty; } } as Tools;
  const result = await runTurn({ text: "make it three" }, memory.parse({}), profile, tools);
  assert.equal(result.message.split("?").length, 2);
  const reply = await runTurn({ text: "browse" }, memory.parse({}), profile, tools, { intent: "checkout" });
  assert.equal(reply.approval, undefined);
});

test("legacy free model stays out of chat; transport blocks redirects, enforces zero caps and a single function", async t => {
  const env = { GENIE_MODEL: process.env.GENIE_MODEL, GENIE_INFERENCE: process.env.GENIE_INFERENCE,
    GENIE_OPENROUTER_KEY: process.env.GENIE_OPENROUTER_KEY };
  t.after(() => { for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  } });
  process.env.GENIE_INFERENCE = "openrouter-free";
  process.env.GENIE_OPENROUTER_KEY = "synthetic";
  process.env.GENIE_MODEL = "automatic";
  assert.equal(runtimePlanner(), undefined);
  process.env.GENIE_MODEL = candidates[0];
  const stub = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(init.redirect, "error");
    const body = JSON.parse(String(init.body));
    assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0, request: 0 });
    assert.equal(body.provider.allow_fallbacks, false);
    assert.deepEqual(body.tools.map((t: { function: { name: string } }) => t.function.name), ["plan_meal"]);
    assert.ok(!JSON.stringify(body).includes("synthetic"));
    return Response.json(modelReply({ intent: "find", query: "rice" }));
  });
  assert.equal(runtimePlanner(), undefined);
  assert.equal((await infer(legacyPlanner(), "rice", AbortSignal.timeout(1000))).plan?.query, "rice");
  assert.equal((await infer(legacyPlanner(), "rice", AbortSignal.abort())).source, "unavailable");
  assert.equal(stub.mock.callCount(), 1);
});

test("uncertain placement reconciles only its preview and returns an owned receipt", async () => {
  const confirmation = crypto.randomUUID();
  const nonce = crypto.randomUUID();
  const state = memory.parse({ pending: { kind: "checkout", confirmation, nonce,
    expires: new Date(Date.now() + 50000).toISOString(), cart: { ...empty, total: 200 } } });
  const calls: string[] = [];
  const tools = { async call(name: string) {
    calls.push(name);
    if (name === "place_order") throw Error("connection lost");
    return { status: "PLACED" };
  }, async orderId(id: string) { assert.equal(id, confirmation); return crypto.randomUUID(); } } as Tools;
  const reply = await runTurn({ text: "yes", nonce }, state, profile, tools);
  assert.deepEqual(calls, ["place_order", "track_order"]);
  assert.equal(reply.order?.status, "PLACED");
  assert.equal(state.pending, undefined);
});

test("a hostile checkout proposal with a filled cart cannot persist a cap or start checkout", async () => {
  const calls: string[] = [];
  const state = memory.parse({});
  const tools = { async call(name: string) {
    calls.push(name);
    if (name === "search_restaurants") return { restaurants: [] };
    return { ...empty, items: [{ dish_id: "D0001" }] };
  } } as Tools;
  const result = await runTurn({ text: "recommend a salad" }, state, profile, tools, { intent: "checkout", max_total: 1 });
  assert.equal(result.approval, undefined);
  assert.equal(state.preferences.max_total, undefined);
  assert.ok(!calls.includes("preview_order"));
});

test("read failure indicates busy; mutation timeout uses independent recovery reads", async () => {
  const busy = { async call() { throw Error("429"); } } as Tools;
  assert.match((await runTurn({ text: "cart" }, memory.parse({}), profile, busy)).message, /busy/);
  let recovered = false;
  const tools = { async call(name: string) {
    if (name === "view_cart") return empty;
    throw Error("timeout");
  }, async recover() { recovered = true; return empty; } } as Tools;
  const reply = await runTurn({ text: "clear cart" }, memory.parse({}), profile, tools);
  assert.ok(recovered);
  assert.equal(reply.cart?.version, 0);
});

test("connection setup failure still retains explicit restrictions and discards approval", () => {
  const state = memory.parse({ pending: { kind: "cancel", order: crypto.randomUUID(),
    nonce: crypto.randomUUID(), expires: new Date().toISOString() } });
  rememberLimits(state, "under ₹330 and I cannot have dairy");
  assert.equal(state.pending, undefined);
  assert.equal(state.preferences.max_total, 330);
  assert.deepEqual(state.preferences.exclude_allergens, ["dairy"]);
  assert.equal(state.preferences.query, undefined);
});

test("follow-up ranking keeps the requested dish and includes cart subtotal and quantity", async () => {
  const state = memory.parse({ preferences: { query: "dosa", max_total: 600, quantity: 2 } });
  const tools = { async call(name: string) {
    if (name === "view_cart") return { ...empty, total: 200, restaurant_id: "R001" };
    return { restaurants: [{ restaurant_id: "R001", rating: 4, cuisine: "South Indian", name: "Cafe",
      dishes: [180, 250].map((price, i) => ({ name: "Dosa", price, dish_id: `D000${i}`, rating: 4 })) }] };
  } } as Tools;
  const result = await runTurn({ text: "something cheaper" }, state, profile, tools);
  assert.deepEqual(result.choices?.map(d => d.price), [180]);
  assert.equal(state.preferences.query, "dosa");
});

test("a broad mock cannot invent a dish or a new allergy; saved limits and verified price win", async () => {
  const planner = mockPlanner({ intent: "find", query: "Dosa", quantity: 2, max_total: 600,
    diet: "nonveg", exclude_allergens: ["dairy"] });
  const text = "What would you suggest for two servings?";
  const prediction = await infer(planner, text, AbortSignal.timeout(1000));
  const state = memory.parse({ preferences: { diet: "veg", exclude_allergens: ["soy"], max_total: 500 } });
  const calls: string[] = [];
  let argumentsSent: unknown;
  const tools = { async call(name: string, args: object) {
    calls.push(name);
    if (name === "view_cart") return empty;
    argumentsSent = args;
    return { restaurants: [{ restaurant_id: "R001", name: "Cafe", cuisine: "South Indian", rating: 4,
      dishes: [{ dish_id: "D0001", name: "Dosa", price: 249 }, { dish_id: "D0002", name: "Dosa", price: 251 }] }] };
  } } as Tools;
  const result = await runTurn({ text }, state, profile, tools, prediction.plan);
  assert.deepEqual(calls, ["view_cart", "search_restaurants"]);
  assert.deepEqual(JSON.parse(JSON.stringify(argumentsSent)), {
    diet: "veg", exclude_allergens: ["soy"], max_total: 500, limit: 20,
  });
  assert.deepEqual(result.choices?.map(d => [d.dish_id, d.price]), [["D0001", 249]]);
  assert.equal(result.approval, undefined);
});

test("untrusted fields and read intents cannot steer the local request", async () => {
  const invented = { intent: "find" as const, max_total: 10, diet: "jain" as const, max_eta_minutes: 5,
    query: "dosa", restaurant: "Fake", exclude_allergens: ["egg"], sort: "price" as const, spice: 0, min_rating: 5 };
  assert.deepEqual(interpret("find rice", invented), interpret("find rice"));
  const state = memory.parse({});
  let lookups = 0;
  await runTurn({ text: "find rice" }, state, profile, {
    async orderId() { lookups++; return undefined; },
    async call(name: string) { return name === "view_cart" ? empty : { restaurants: [] }; },
  } as Tools, { intent: "track" });
  assert.equal(lookups, 0);
});

test("ground negation, serving units, diet and separate money from ETA", () => {
  const p = interpret("Mujhe do plates Jain dosa, doodh nahi, teekha nahi, 350 rupaye se zyada nahi, 25 min ke andar");
  assert.deepEqual(p.exclude_allergens, ["dairy"]);
  assert.deepEqual([p.query, p.quantity, p.diet, p.spice, p.max_total, p.max_eta_minutes],
    ["dosa", 2, "jain", "mild", 350, 25]);
  assert.equal(interpret("no non-veg").diet, "veg");
  assert.equal(interpret("not hot").spice, "mild");
  assert.deepEqual(interpret("leave out peanuts and soy").exclude_allergens, ["peanut", "soy"]);
  assert.deepEqual(interpret("not allergic to milk, avoid eggs").exclude_allergens, ["egg"]);
});

test("unresolved constraints survive checkout, direct ID, persistence and connection failure", async () => {
  for (const text of ["keep it under five hundred", "hot and mild", "not Jain", "spice level 8",
    "pasta, strictly low sodium", "one or two plates", "deliver by 8 pm", "rice without", "I react badly to basil"]) {
    for (const interrupted of [false, true]) {
      const state = memory.parse({ choices: ["D0001"], preferences: { max_total: 720 } });
      const calls: string[] = [];
      const tools = { async call(name: string) {
        calls.push(name);
        return name === "search_restaurants" ? { restaurants: [] } : { ...empty, items: [{ dish_id: "D0001" }] };
      } } as Tools;
      if (interrupted) rememberLimits(state, text);
      else {
        const reply = await runTurn({ text }, state, profile, tools, { intent: "find", query: "pasta" });
        assert.match(reply.message, /\?|cannot verify/i, text);
      }
      const restored = memory.parse(state);
      assert.deepEqual(restored.choices, [], text);
      for (const action of ["add D0001", "checkout"]) {
        const reply = await runTurn({ text: action }, restored, profile, tools);
        assert.equal(reply.approval, undefined);
      }
      assert.ok(calls.every(n => n === "view_cart" || n === "search_restaurants"), text);
      assert.equal(restored.preferences.max_total, 720, text);
    }
  }
});

test("a search proposal can rearrange the complete dish phrase only", () => {
  const text = "I want a roll with paneer, under ₹400";
  assert.equal(interpret(text).query, "roll paneer");
  assert.equal(interpret(text, { intent: "find", query: "paneer roll" }).query, "paneer roll");
  for (const query of ["paneer", "chicken roll", "D0001", "roll with paneer", "paneer roll roll"]) {
    assert.equal(interpret(text, { intent: "find", query }).query, "roll paneer");
  }
});

test("search-only native contract refuses every broad field before controller dispatch", async t => {
  const { qualificationPlanner, shortlist } = await import("../lib/agent/inference.ts");
  const env = { GENIE_MODEL: "", GENIE_INFERENCE: "off", GENIE_BENCHMARK: "off", GENIE_GROQ_KEY: "synthetic" };
  const planner = qualificationPlanner(shortlist[0], env, "hybrid-free-only");
  assert.ok(planner);
  assert.equal(qualificationPlanner(shortlist[1], env, "hybrid-free-only"), undefined);
  let args: object = { intent: "find", query: "paneer roll" };
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json(modelReply(args)));
  const ask = () => infer(planner, "a roll with paneer", AbortSignal.timeout(1000));
  assert.equal((await ask()).plan?.query, "paneer roll");
  const [, init] = stub.mock.calls[0].arguments as unknown as [string, RequestInit];
  const schema = JSON.parse(String(init.body)).tools[0].function.parameters;
  assert.deepEqual(Object.keys(schema.properties), ["intent", "query"]);
  assert.deepEqual(schema.properties.intent.enum, ["find", "clarify"]);
  assert.equal(schema.additionalProperties, false);
  for (args of [{ intent: "track" }, { intent: "find", max_total: 300 }, { intent: "find", confirmed: true },
    { intent: "find", exclude_allergens: ["dairy"] }, { intent: "find", quantity: 1 }]) {
    assert.equal((await ask()).outcome, "invalid_arguments");
  }
  assert.equal(runtimePlanner(), undefined);
});

test("retain modifiers, reject ambiguous numbers and protect ID searches from ignored qualifiers", async () => {
  for (const text of ["D0001, heart friendly", "menu R001 except garlic", "find D0001 or D0002",
    "I need 2-3 servings", "food for eleven people", "₹450 or ₹700", "dosa below ₹300 per person",
    "no peanuts and include peanuts", "veg or egg only", "strict non-veg", "mild or spicy",
    "no spice at all", "dosa in 20 to 30 minutes", "biryani for a couple of people", "keep below ₹1,20"]) {
    const calls: string[] = [];
    const state = memory.parse({});
    const tools = { async call(name: string) {
      calls.push(name);
      return name === "view_cart" ? empty : { restaurants: [] };
    } } as Tools;
    const reply = await runTurn({ text }, state, profile, tools);
    assert.match(reply.message, /\?|cannot verify/, text);
    assert.ok(state.unresolved || state.preferences.exclude_allergens?.includes("unknown"), text);
    assert.ok(calls.every(n => n === "view_cart"), text);
  }
  assert.equal(interpret("dosa with no peanuts, Jain").diet, "jain");
  assert.deepEqual(interpret("dosa with no peanuts, Jain").exclude_allergens, ["peanut"]);
  assert.equal(interpret("I want pavbhaji", { intent: "find", query: "pav bhaji" }).query, "pav bhaji");
});

test("one clear reply resolves a count; a reset is deliberate and saved allergies still apply", async () => {
  const state = memory.parse({});
  const tools = { async call(name: string) {
    return name === "view_cart" ? empty : { restaurants: [] };
  } } as Tools;
  await runTurn({ text: "two or three portions, under 600" }, state, profile, tools);
  assert.equal(state.unresolved, "quantity");
  await runTurn({ text: "three portions" }, state, profile, tools);
  assert.equal(state.unresolved, undefined);
  assert.equal(state.preferences.quantity, 3);
  assert.equal(state.preferences.max_total, 600);
  await runTurn({ text: "something light" }, state, profile, tools);
  assert.equal(state.unresolved, "limits");
  await runTurn({ text: "new request" }, state, profile, tools);
  assert.equal(state.unresolved, undefined);
  const reply = await runTurn({ text: "dosa" }, state, { ...profile, allergens: ["fish"] }, tools);
  assert.match(reply.message, /cannot verify/);
});

test("exact spice zero, deliberate tightening, disallowed relaxation and vague follow-ups", async () => {
  assert.equal(interpret("no spice").spice, 0);
  const state = memory.parse({ preferences: { spice: "hot", max_total: 400, max_eta_minutes: 45, diet: "veg" } });
  const tools = { async call(name: string) {
    return name === "view_cart" ? empty : { restaurants: [] };
  } } as Tools;
  await runTurn({ text: "actually mild, under 350 in 30 minutes" }, state, profile, tools);
  assert.equal(state.preferences.spice, "mild");
  assert.equal(state.preferences.max_total, 350);
  assert.equal(state.preferences.max_eta_minutes, 30);
  assert.equal(state.preferences.diet, "veg");
  const changed = await runTurn({ text: "now under 500" }, state, profile, tools);
  assert.match(changed.message, /new request/);
  assert.equal(state.preferences.max_total, 350);
  const vague = await runTurn({ text: "surprise me" }, state, profile, tools, { intent: "find", query: "pizza" });
  assert.equal(vague.choices, undefined);
  assert.match(vague.message, /\?/);
});

test("a clock time is not a restaurant; a bare count cannot erase an unchecked phrase", async () => {
  for (const text of ["delivery at 7 pm", "food at 18:00", "one or two rolls, carbs controlled"]) {
    const state = memory.parse({});
    const calls: string[] = [];
    const tools = { async call(name: string) {
      calls.push(name);
      return name === "view_cart" ? empty : { restaurants: [] };
    } } as Tools;
    await runTurn({ text }, state, profile, tools);
    delete state.preferences.query; // route discards unverified terms when no choices were shown
    await runTurn({ text: "two" }, state, profile, tools);
    await runTurn({ text: "add D0004" }, state, profile, tools);
    assert.ok(state.unresolved, text);
    assert.ok(calls.every(name => name === "view_cart"), text);
  }
});
