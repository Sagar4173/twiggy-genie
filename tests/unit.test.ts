import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { evalProfile, webProfile, credentials } from "../lib/auth/validation.ts";
import { hashPassword, matchesPassword } from "../lib/auth/password.ts";

const input = { city: "Bengaluru", diet: "veg", allergens: [], budget: 500 };

test("four diets and exact conversion to paise", () => {
  for (const diet of ["veg", "nonveg", "eggetarian", "jain"]) {
    const result = evalProfile.parse({ ...input, diet, budget: 19.99 });
    assert.equal(result.defaultBudget, 1999);
    assert.equal(result.diet, diet);
    assert.equal(result.lat, 12.9716);
    assert.ok(result.address.includes(input.city));
  }
});

test("preserves unknown allergies and canonicalizes known aliases", () => {
  const result = webProfile.parse({
    ...input, address: "  Test lane ", city: "pune",
    allergens: ["Fish", "GROUNDNUT", "peanut", "Tree Nut"],
  });
  assert.deepEqual(result.allergens, ["fish", "peanut", "tree_nut"]);
  assert.equal(result.city, "Pune");
  assert.equal(result.address, "Test lane");
});

test("strict profile input and money bounds", () => {
  for (const patch of [
    ...[undefined, null, "500", 1.123, 0, -1, Infinity, 21474836.48].map(budget => ({ budget })),
    { diet: "egg" }, { allergens: [null] }, { allergens: [" "] }, { allergens: ["a\0"] },
    { allergens: "soy" }, { city: "unknown" }, { city: "constructor" }, { user_id: "other" },
    { admin: true }, { address: "override" },
  ]) assert.equal(evalProfile.safeParse({ ...input, ...patch }).success, false);
  assert.equal(webProfile.safeParse({ ...input, address: " " }).success, false);
});

test("canonical email, bounded passwords and no password whitespace rewriting", async () => {
  const password = ` ${randomBytes(24).toString("hex")} `;
  const email = " TEST@example.invalid ";
  assert.equal(credentials.parse({ email, password }).email, "test@example.invalid");
  assert.ok(!credentials.safeParse({ email, password: password.slice(0, 4) }).success);
  const hash = await hashPassword(password);
  assert.ok(hash !== await hashPassword(password));
  assert.ok(await matchesPassword(password, hash));
  assert.ok(!await matchesPassword(password.trim(), hash));
  assert.ok(!await matchesPassword(password, null));
});
