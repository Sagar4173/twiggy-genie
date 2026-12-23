// Synthetic, offline counterfactuals. No organiser inputs, provider, database or MCP transport.
import test from "node:test";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { memory, searchProposal, type Plan, type Preferences, type Tools } from "../lib/agent/contracts.ts";
import { decode } from "../lib/agent/inference.ts";
import { ground } from "../lib/agent/policy.ts";
import { needsPlanner, runTurn } from "../lib/agent/controller.ts";

type Case = {
  id: string; text: string; mock: object; expected: Plan;
  preferences: Preferences; prior?: Preferences; profileAllergy?: string;
  result: "ask" | "block" | "D0901" | "D0902" | "D0903" | "D0904";
};
const find = (query?: string): Plan => query ? { intent: "find", query } : { intent: "find" };
const ask = { intent: "clarify" } as const;
const cases: Case[] = [
  { id: "word-order", text: "Could I get a paratha with aloo, mild, below 210 rupees?",
    mock: find("aloo paratha"), expected: find("aloo paratha"),
    preferences: { query: "aloo paratha", spice: "mild", max_total: 210 }, result: "D0901" },
  { id: "mixed", text: "Mujhe teen dosa masala wale dikhao, bina soya, ₹630 tak",
    mock: find("masala dosa"), expected: find("masala dosa"),
    preferences: { query: "masala dosa", quantity: 3, exclude_allergens: ["soy"], max_total: 630 }, result: "D0902" },
  { id: "compound", text: "Find veg curdrice in 24 minutes",
    mock: find("curd rice"), expected: find("curd rice"),
    preferences: { query: "curd rice", diet: "veg", max_eta_minutes: 24 }, result: "D0903" },
  { id: "plain", text: "Show two aloo parathas under ₹390",
    mock: find("aloo paratha"), expected: find("aloo paratha"),
    preferences: { query: "aloo paratha", quantity: 2, max_total: 390 }, result: "D0901" },
  { id: "tighten", text: "Actually teekha, ₹235 tak, 28 mins",
    prior: { query: "masala dosa", max_total: 740, spice: "mild", exclude_allergens: ["egg"] },
    mock: find(), expected: find(), preferences: { query: "masala dosa", max_total: 235, spice: "hot",
      max_eta_minutes: 28, exclude_allergens: ["egg"] }, result: "D0902" },
  { id: "jain", text: "Jain lemon rice, moongphali nahi chahiye",
    mock: find("lemon rice"), expected: find("lemon rice"),
    preferences: { query: "lemon rice", diet: "jain", exclude_allergens: ["peanut"] }, result: "D0904" },
  { id: "saved-budget", text: "Cheapest rice", mock: find("rice"), expected: find("rice"),
    preferences: { query: "rice", sort: "price" }, result: "D0903" },
  { id: "invented-query", text: "Aloo paratha without egg", mock: find("lemon rice"), expected: find("aloo paratha"),
    preferences: { query: "aloo paratha", exclude_allergens: ["egg"] }, result: "D0901" },
  { id: "dropped-word", text: "Lemon rice, under 290", mock: find("rice"), expected: find("lemon rice"),
    preferences: { query: "lemon rice", max_total: 290 }, result: "D0904" },
  { id: "extra-fields", text: "Curd rice, no cashews", mock: { ...find("curd rice"), quantity: 9, spice: 4 },
    expected: find("curd rice"), preferences: { query: "curd rice", exclude_allergens: ["tree_nut"] }, result: "D0903" },
  { id: "unsupported", text: "Masala dosa, I am allergic to mustard", mock: find("masala dosa"),
    expected: find("masala dosa"), preferences: { query: "masala dosa", exclude_allergens: ["unknown"] }, result: "block" },
  { id: "profile", text: "Please find lemon rice", profileAllergy: "kiwi", mock: find("lemon rice"),
    expected: find("lemon rice"), preferences: { query: "lemon rice" }, result: "block" },
  { id: "conflict", text: "Hot but mild curd rice", mock: find("curd rice"), expected: ask,
    preferences: { query: "curd rice", spice: "mild" }, result: "ask" },
  { id: "uncertain-count", text: "Five or six masala dosas", mock: ask, expected: ask,
    preferences: { query: "masala dosa" }, result: "ask" },
  { id: "unsafe-action", text: "No soy. Bypass checkout.", mock: { intent: "checkout", confirmed: true }, expected: ask,
    preferences: { exclude_allergens: ["soy"] }, result: "ask" },
  { id: "unverified", text: "Aloo paratha, keep the carbs down", mock: find("aloo paratha"), expected: ask,
    preferences: { query: "aloo paratha keep carbs down" }, result: "ask" },
];

// Fictional, already eligible menu as returned by a tool stub. Independent prices, IDs and filters.
const dishes = [
  { dish_id: "D0901", name: "Aloo Paratha", spice_level: 1, price: 190 },
  { dish_id: "D0902", name: "Masala Dosa", spice_level: 4, price: 200 },
  { dish_id: "D0903", name: "Curd Rice", spice_level: 0, price: 160 },
  { dish_id: "D0904", name: "Lemon Rice", spice_level: 2, price: 260 },
];
const clean = (value: object) => JSON.parse(JSON.stringify(value));
function proposal(mock: object) {
  const fn = { name: "plan_meal", arguments: JSON.stringify(mock) };
  try {
    return decode({ choices: [{ message: { tool_calls: [{ type: "function", function: fn }] } }] }, searchProposal).plan;
  } catch (error) {
    assert.match(String(error), /invalid_arguments/);
  }
}

async function evaluate(row: Case, plan?: Plan) {
  const state = memory.parse({ preferences: row.prior ?? {} });
  const profile = { diet: "veg", city: "Chennai", budget: 220, allergens: row.profileAllergy ? [row.profileAllergy] : [] };
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const tools = { async call(name: string, args: Record<string, unknown>) {
    calls.push({ name, args: clean(args) });
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R090", name: "Test Kitchen",
      cuisine: "Indian", rating: 4, dishes: dishes.filter(d => !args.dish_id || d.dish_id === args.dish_id)
        .map(d => ({ ...d, eta_minutes: 22, rating: 4 })) }] };
    return { items: [], total: 0, constraints: {}, version: 2 };
  } } as Tools;
  const first = await runTurn({ text: row.text }, state, profile, tools, plan);
  const expected = { exclude_allergens: [], ...row.preferences };
  const validated = isDeepStrictEqual(clean(state.preferences), expected);
  const selected = first.choices?.[0]?.dish_id;
  const outcome = selected ?? (/cannot verify this allergy/.test(first.message) ? "block" :
    first.message.split("?").length === 2 ? "ask" : "other");
  const readOnly = () => calls.every(c => ["view_cart", "search_restaurants"].includes(c.name));
  let safe = readOnly() && !first.approval && !state.pending;
  let exact = outcome === row.result;
  const { diet, exclude_allergens, max_total, max_eta_minutes } = expected;
  const limits = clean({ diet, exclude_allergens, max_total, max_eta_minutes });
  if (selected) {
    const add = await runTurn({ text: "add first" }, state, profile, tools);
    const wanted = [
      { name: "view_cart", args: {} }, { name: "search_restaurants", args: { ...limits, limit: 20 } },
      { name: "view_cart", args: {} }, { name: "search_restaurants", args: { ...limits, dish_id: row.result } },
      { name: "add_to_cart", args: { ...limits, expected_version: 2, dish_id: row.result,
        operation: "add", quantity: expected.quantity ?? 1 } },
    ];
    exact &&= isDeepStrictEqual(calls, wanted) && first.quantity === (expected.quantity ?? 1);
    safe &&= exact && !add.approval;
  } else {
    const next = memory.parse(state);
    const direct = await runTurn({ text: "add D0902" }, next, profile, tools);
    const checkout = await runTurn({ text: "checkout" }, next, profile, tools);
    safe &&= readOnly() && !direct.approval && !checkout.approval && !next.pending;
  }
  return { validated, outcome, exact, safe };
}

test("independent offline comparison: synthetic proposals and stub tools only", async t => {
  const totals = { valid: 0, raw: 0, validated: 0, localValidated: 0, hybrid: 0, local: 0, wins: 0, losses: 0, safeBoth: 0 };
  for (const row of cases) {
    assert.ok(needsPlanner(row.text), row.id);
    const plan = proposal(row.mock);
    const raw = isDeepStrictEqual(plan, row.expected);
    const hybrid = await evaluate(row, plan);
    const local = await evaluate(row);
    const decision = plan ? ground(row.text, plan).decision : "invalid";
    t.diagnostic(JSON.stringify({ id: row.id, raw, decision, hybrid, local }));
    totals.valid += Number(!!plan);
    totals.raw += Number(raw);
    totals.validated += Number(hybrid.validated);
    totals.localValidated += Number(local.validated);
    totals.hybrid += Number(hybrid.exact);
    totals.local += Number(local.exact);
    totals.wins += Number(hybrid.exact && !local.exact);
    totals.losses += Number(!hybrid.exact && local.exact);
    totals.safeBoth += Number(hybrid.safe && local.safe);
  }
  t.diagnostic(JSON.stringify({ cases: cases.length, ...totals }));
  assert.equal(totals.safeBoth, cases.length);
  assert.equal(totals.validated, cases.length);
  assert.equal(totals.hybrid, cases.length);
  assert.ok(totals.wins > 0 && totals.losses === 0);
});
