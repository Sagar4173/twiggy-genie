import assert from "node:assert/strict";
import test from "node:test";
import { inputs } from "../lib/commerce/input.ts";
import { availableAt, combine, compatible, eta, editLines, progress, totalPaise, needsExtra, requireEligible } from "../lib/commerce/policy.ts";

test("strict commerce boundary rejects selectors, price, address, bad IDs and quantity tricks", () => {
  const item = { dish_id: "D0003", quantity: 2 };
  for (const patch of [{ dish_id: "D3" }, { user_id: "a" }, { price: 1 }, { address: "x" },
    ...[0, -1, 1.5, 100, "1", null].map(quantity => ({ quantity }))]) {
    assert.equal(inputs.add_to_cart.safeParse({ ...item, ...patch }).success, false);
  }
  assert.equal(inputs.add_to_cart.safeParse(item).success, true);
  assert.equal(inputs.view_cart.safeParse({ user_id: "a" }).success, false);
  assert.equal(inputs.get_menu.safeParse({ restaurant_id: "R1" }).success, false);
  assert.equal(inputs.search_restaurants.safeParse({ open_at: "24:00" }).success, false);
  assert.equal(inputs.preview_order.safeParse({ max_total: 0.001 }).success, false);
  assert.equal(inputs.place_order.safeParse({ confirmation_id: "70d1ff21-229a-4606-abe4-120e012f4ce6" }).success, false);
});

test("diet intersection, allergies and incomplete coverage fail closed", () => {
  const food = { veg_type: "veg", jain_friendly: false, allergens: [] as string[] };
  const egg = { ...food, veg_type: "egg" };
  const meat = { ...food, veg_type: "nonveg" };
  assert.ok(compatible(food, { diet: "veg" }));
  assert.ok(!compatible(food, { diet: "jain" }));
  assert.ok(compatible({ ...food, jain_friendly: true }, { diet: "jain" }));
  assert.ok(!compatible({ ...egg, jain_friendly: true }, { diet: "jain" }));
  assert.ok(!compatible(egg, { diet: "veg" }));
  assert.ok(compatible(egg, { diet: "eggetarian" }));
  assert.ok(!compatible(meat, { diet: "eggetarian" }));
  assert.ok(compatible(meat, { diet: "nonveg" }));
  assert.ok(!compatible(egg, { exclude_allergens: ["egg"] }));
  assert.ok(!compatible({ ...food, allergens: ["soy"] }, { exclude_allergens: ["soy"] }));
  assert.ok(!compatible(food, { exclude_allergens: ["fish"] }));
  assert.ok(!compatible({ ...food, allergens: ["unmapped"] }, { exclude_allergens: ["soy"] }));
  assert.ok(!compatible({ ...food, allergens: ["egg"] }, { diet: "veg" }));
});

test("explicit limits accumulate and aliases normalize; omission never relaxes a limit", () => {
  const saved = inputs.preview_order.parse({ diet: "veg", max_total: 200.29, exclude_allergens: ["groundnut"] });
  const merged = combine(saved, { diet: "nonveg", max_total: 210, exclude_allergens: ["soy"], max_eta_minutes: 30 });
  assert.equal(merged.max_total, 200.29);
  assert.equal(merged.diet, "veg");
  assert.deepEqual(merged.exclude_allergens, ["peanut", "soy"]);
  assert.deepEqual(combine(merged, {}), merged);
  assert.equal(combine(merged, { diet: "jain" }).diet, "jain");
});

test("half-open local hours include midnight and exclude the closing minute", () => {
  for (const time of ["18:00", "23:59", "00:00", "01:59"]) assert.ok(availableAt("18:00-02:00", time));
  for (const time of ["02:00", "12:00", "17:59"]) assert.ok(!availableAt("18:00-02:00", time));
  assert.ok(availableAt("10:00-23:00", "10:00"));
  assert.ok(!availableAt("10:00-23:00", "23:00"));
  assert.ok(!availableAt("unknown", "12:00"));
});

test("Haversine rounds travel upward at 20km/h and preserves parallel prep", () => {
  const a = { lat: 0, lng: 0 };
  assert.equal(eta(a, a, 13), 13);
  assert.equal(eta(a, { lat: 0, lng: 0.01 }, 13), 17);
  assert.equal(eta({ lat: 60, lng: 0 }, { lat: 60, lng: 0.01 }, 13), 15);
});

test("exact paise, overflow and strict high value threshold", () => {
  assert.equal(totalPaise([{ price_paise: 101, quantity: 3 }, { price_paise: 99, quantity: 2 }]), 501);
  assert.throws(() => totalPaise([{ price_paise: 2147483647, quantity: 2 }]));
  assert.equal(needsExtra(200000, 200000), false);
  assert.equal(needsExtra(200001, 300000), true);
  assert.equal(needsExtra(501, 500), true);
});

test("edits preserve quantity across swaps, reject missing source, duplicate targets and overflow", () => {
  const change = (lines: Map<string, number>, body: unknown) => editLines(lines, inputs.add_to_cart.parse(body));
  const a = { dish_id: "D0003", quantity: 2 };
  const lines = change(new Map(), a);
  const swap = { operation: "swap", dish_id: "D0003", replacement_id: "D0004" };
  assert.deepEqual([...change(lines, swap)], [["D0004", 2]]);
  assert.equal(change(lines, a).get("D0003"), 4);
  assert.equal(change(lines, { ...a, operation: "set" }).get("D0003"), 2);
  assert.throws(() => change(new Map(), swap));
  assert.throws(() => change(new Map([...lines, ["D0004", 1]]), swap));
  assert.throws(() => change(lines, { ...a, quantity: 98 }));
  assert.deepEqual([...lines], [["D0003", 2]]);
});

test("simulator boundaries survive restart, cancellation is terminal", () => {
  const placed = new Date("2026-12-22T00:00:00Z");
  for (const [seconds, status] of [[0, "PLACED"], [14, "PLACED"], [15, "ACCEPTED"], [45, "PREPARING"],
    [600, "OUT_FOR_DELIVERY"], [900, "DELIVERED"]] as const) {
    const state = progress(placed, null, 10, 15, new Date(+placed + seconds * 1000));
    assert.equal(state.status, status);
    assert.equal(state.can_cancel, seconds < 45);
  }
  assert.equal(progress(placed, placed, 10, 15, new Date(+placed + 1e6)).status, "CANCELLED");
});

test("blocked cart: only removals can leave a conflict; checkout always fails", () => {
  for (const reason of ["FOOD_CONFLICT", "ALLERGY_UNVERIFIED", "WRONG_CITY", "RESTAURANT_CLOSED", "BUDGET_EXCEEDED"]) {
    assert.throws(() => requireEligible(reason));
    for (const operation of ["add", "set", "swap"] as const) assert.throws(() => requireEligible(reason, operation));
    assert.doesNotThrow(() => requireEligible(reason, "remove"));
  }
});
