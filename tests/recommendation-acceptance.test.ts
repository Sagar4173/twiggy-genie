import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reserve, scenarios, useful } from "./recommendation-cases.ts";
import { recommendation } from "../lib/agent/comparison.ts";

test("one reservation, ordered slots consumed before failure; no retry or third attempt", () => {
  const temp = mkdtempDisposableSync(join(tmpdir(), "twiggy-acceptance-"));
  try {
    const dir = join(temp.path, "run");
    const take = reserve(dir, "offline");
    assert.throws(() => reserve(dir, "offline"));
    assert.throws(() => take(1));
    take(0);
    assert.throws(() => take(0));
    take(1);
    assert.throws(() => take(2));
  } finally { temp.remove(); }
});

test("semantic acceptance requires the context and a verified advantage; rejects invented fields", () => {
  assert.equal(useful(scenarios[0], { pick: 2, compare: 1, reason: "faster" }), false);
  assert.equal(useful(scenarios[0], { pick: 3, compare: 1, reason: "cheaper" }), false);
  assert.equal(useful(scenarios[0], { pick: 3, compare: 2, reason: "cheaper" }), true);
  assert.equal(useful(scenarios[1], { pick: 3, compare: 1, reason: "faster" }), true);
  assert.equal(useful(scenarios[1], { pick: 6, compare: 1, reason: "cheaper" }), false);
  for (const extra of ["dish_id", "price", "rating", "minutes", "confirmed", "user_id", "diet", "allergens", "max_total"]) {
    assert.equal(recommendation.safeParse({ pick: 3, compare: 2, reason: "cheaper", [extra]: 1 }).success, false);
  }
});
