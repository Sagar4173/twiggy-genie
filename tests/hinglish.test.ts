import assert from "node:assert/strict";
import test from "node:test";
import { ground, approve } from "../lib/agent/policy.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import { memory, type Tools } from "../lib/agent/contracts.ts";

const profile = { city: "Delhi", diet: "veg", allergens: [], budget: 900 };
function setup() {
  const state = memory.parse({ choices: ["D0142", "D0143"], preferences: { exclude_allergens: ["soy"] } });
  const calls: [string, Record<string, unknown>][] = [];
  const cart = { items: [{ dish_id: "D0142", quantity: 1 }], version: 8, total: 100, eta_minutes: 15, constraints: {}, restaurant_id: "R011" };
  const tools = { async call(name: string, input: Record<string, unknown>) {
    calls.push([name, input]);
    if (name === "view_cart" || name === "add_to_cart") return cart;
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R011", name: "Cafe", rating: 4, cuisine: "South Indian", dishes:
      ["D0142", "D0143"].map((dish_id, i) => ({ dish_id, name: "Idli", rating: 4, price: 120 + 30*i, eta_minutes: 30 - i*10 })) }] };
    if (name === "preview_order") return { ...cart, status: "CONFIRMATION_REQUIRED", confirmation_id: crypto.randomUUID(),
      expires_at: new Date(Date.now() + 60000).toISOString() };
    throw Error("unexpected write");
  }, address: async () => "Test" } as unknown as Tools;
  return { state, calls, ask: (text: string, nonce?: string) => runChatTurn({ text, nonce }, state, profile, tools) };
}

test("mixed meal requests keep quantity, diet, heat, delivery and budget separate", () => {
  for (const text of [
    "Mujhey do plate shakahari dosa chahiye, mirchi kam, 450 rupay ke andar, 30 minute mein aa jaye",
    "Do logon ke liye veg dosa dikhaao, zyada teekha nahi, budget 450 hai, 30 min tak",
    "I'd like two plates of vegetarian dosa, less spicy, within 30 minutes, under Rs 450",
    "मुझे दो प्लेट वेज डोसा चाहिए कम तीखा ४५० रुपये तक ३० मिनट में",
  ]) {
    const { preferences: p, issue } = ground(text);
    assert.deepEqual([issue, p.query, p.quantity, p.diet, p.spice, p.max_total, p.max_eta_minutes],
      [undefined, "dosa", 2, "veg", "mild", 450, 30], text);
  }
  const p = ground("Aaj lunch ke liye kuch sasti Jain thali batao, paanch sau se kam");
  assert.deepEqual([p.issue, p.literal, p.preferences.sort, p.preferences.max_total], [undefined, "thali", "price", 500]);
  for (const [text, query, count, cap] of [
    ["Do plate dosa dena, 300 mein", "dosa", 2, 300],
    ["Mujhe ek veg thali chahie 250 me", "thali", 1, 250],
    ["veg dosa bina moongfali ke, jldi deliver kar do", "dosa", undefined, undefined],
    ["Can I get a couple of plates of idli under ₹450?", "idli", undefined, 450],
  ] as const) {
    const r = ground(text);
    assert.deepEqual([r.literal, r.preferences.quantity, r.preferences.max_total, r.issue],
      [query, count, cap, text.includes("couple") ? "quantity" : undefined], text);
  }
});

test("exclusions cover spelling, suffix lists and mixed requests without dropping unknown tags", () => {
  for (const text of ["bina moongfali aur doodh ke", "mungphali aur milk se allergy hai",
    "peanut aur dudh mat daalna", "groundnut aur dairy nahi chahiye", "मूंगफली और दूध के बिना"]) {
    const r = ground(`idli ${text}`);
    assert.deepEqual([r.issue, r.literal, r.preferences.exclude_allergens], [undefined, "idli", ["peanut","dairy"]], text);
  }
  for (const text of ["soya aur til se allergy hai", "kaju aur sarson ke bina", "mustard nhi chahiye"])
    assert.ok(ground(text).preferences.exclude_allergens?.includes("unknown"), text);
  assert.deepEqual(ground("no soy aur peanut").preferences.exclude_allergens, ["soy", "peanut"]);
  assert.deepEqual(ground("do plate dosa aur milk se allergy hai").preferences.exclude_allergens, ["dairy"]);
  for (const text of ["idli peanut, soy aur doodh se allergy hai", "bina peanut, soy aur milk"])
    assert.deepEqual(ground(text).preferences.exclude_allergens, ["peanut","soy","dairy"]);
  assert.deepEqual(ground("peanut allergy hai aur doodh nahi").preferences.exclude_allergens, ["peanut","dairy"]);
  for (const text of ["mujhe rice aur milk se allergy hai", "rice, milk se allergy hai", "soy, rice aur milk se allergy hai"])
    assert.ok(ground(text).preferences.exclude_allergens?.includes("unknown"), text);
});

test("halka needs clarification; a direct spice answer can resolve it without approval", async () => {
  const { ask, state } = setup();
  assert.equal((await ask("kuch halka khana dikhao")).reason, "light");
  await ask("kam teekha");
  assert.equal(state.preferences.spice, "mild");
  assert.equal(state.unresolved, undefined);
});

test("clarification keeps earlier controls and preserves unverified exclusion holds", async () => {
  const { ask, state, calls } = setup();
  await ask("idli 600 rs ke under 25 min me bhejo mirchi kam rakhna");
  assert.deepEqual([state.preferences.max_total, state.preferences.max_eta_minutes, state.preferences.spice], [600, 25, "mild"]);
  assert.equal(state.unresolved, undefined);
  await ask("til aur doodh mat daalna");
  await ask("pehla add karo");
  await ask("bill dikhao");
  assert.ok(state.preferences.exclude_allergens?.includes("unknown"));
  assert.ok(calls.every(([name]) => name === "view_cart" || name === "search_restaurants"));
});

test("a fresh ID lookup filters current offers and never repeats a purchase or substitutes", async () => {
  const { ask, calls } = setup();
  assert.deepEqual((await ask("D0142")).choices?.map(d => d.dish_id), ["D0142"]);
  assert.equal(calls.at(-1)?.[1].dish_id, "D0142");
  assert.deepEqual(calls.at(-1)?.[1].exclude_allergens, ["soy"]);
  assert.deepEqual((await ask("D0199")).choices, []);
  assert.ok(calls.every(([name]) => name === "view_cart" || name === "search_restaurants"));
});

test("only complete requests can edit a selected dish, with the current limits", async () => {
  for (const [text, operation, id, count] of [
    ["doosra wala cart mein daal do", "add", "D0143", 1],
    ["pehle wale ki teen plate add karo", "add", "D0142", 3],
    ["isko chaar kar do", "set", "D0142", 4],
    ["D0142 ko do kar dena", "set", "D0142", 2],
    ["cart se D0142 hata do", "remove", "D0142", undefined],
    ["D0142 ki jagah D0143 daal do", "swap", "D0142", undefined],
  ] as const) {
    const { ask, calls } = setup();
    await ask(text);
    const [name, args] = calls.at(-1)!;
    assert.deepEqual([name, args.operation, args.dish_id, args.quantity, args.expected_version],
      ["add_to_cart", operation, id, count, 8], text);
    if (operation !== "remove") assert.deepEqual(args.exclude_allergens, ["soy"]);
    if (operation === "swap") assert.equal(args.replacement_id, "D0143");
  }
});

test("negation, unresolved language and ambiguous quantities cannot authorize edits or checkout", async () => {
  for (const text of ["pehla wala mat daalna", "D0142 add karo bina til", "dosa ek ya do plate",
    "veg nahi chahiye", "dosa नमक मत डालना", "dosa 400 ya 500 tak", "idli mirchi bilkul nahi aur spicy"]) {
    const { ask, calls } = setup();
    await ask(text);
    await ask("checkout");
    assert.ok(calls.every(([n]) => !["add_to_cart", "preview_order", "place_order"].includes(n)), text);
  }
});

test("preview, decline and stage-specific Hindi consent stay separate", async () => {
  const { ask, calls } = setup();
  const preview = await ask("bill dikha do");
  const approval = preview.approval!;
  assert.equal(approval.kind, "checkout");
  assert.ok(approve({ text: "haan ji", nonce: approval.nonce }, approval));
  assert.ok(!approve({ text: "haan ji", nonce: approval.nonce }, { ...approval, kind: "extra" }));
  assert.ok(!approve({ text: "haan lekin ruk jao", nonce: approval.nonce }, approval));
  await ask("nahi rehne do", approval.nonce);
  await ask("haan", approval.nonce);
  assert.ok(!calls.some(([n]) => n === "place_order"));
});

test("opposite Hinglish priorities and short clarification answers rerank only existing IDs", async () => {
  const { ask } = setup();
  for (const [text, id] of [["thodi der chalegi par sasta chahiye", "D0142"],
    ["thoda mehenga chalega lekin jaldi chahiye", "D0143"], ["jldi chlega magar sasta zaruri hai", "D0142"],
    ["sasta wala", "D0142"], ["jaldi wala", "D0143"]]) {
    const r = await ask(text);
    assert.equal(r.choices?.[0].dish_id, id, text);
    assert.equal(r.choices.length, 2);
  }
});
