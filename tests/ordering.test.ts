import test from "node:test";
import assert from "node:assert/strict";
import { memory, turn, type Tools, type Cart, type Reply } from "../lib/agent/contracts.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import * as workspace from "../lib/agent/workspace.ts";

const profile = { city: "Delhi", diet: "veg", allergens: [], budget: 500 };
const cart: Cart = { version: 3, total: 0, restaurant_id: null, items: [], constraints: {},
  blocked_reason: null, eta_minutes: 0, requires_additional_confirmation: false, over_default_budget: false };
function setup() {
  const state = memory.parse({ preferences: { quantity: 2, max_total: 460, exclude_allergens: ["soy"] },
    choices: ["D0102", "D0101", "D0120", "D0999"] });
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const tools = { orderId: async () => "latest", async call(name: string, args: Record<string, unknown>) {
    calls.push({ name, args });
    if (name === "view_cart") return cart;
    if (name === "track_order") return { status: "ACCEPTED", order_id: args.order_id };
    if (name === "search_restaurants") return { restaurants: [{ restaurant_id: "R101", name: "Cafe", rating: 4,
      dishes: [["D0101", 200], ["D0102", 180], ["D0120", 260], ["D0121", 150]].map(([dish_id, price]) =>
        ({ dish_id, name: "Dosa", price, rating: 4.5, eta_minutes: 22, spice_level: 1 })) }] };
    if (name === "add_to_cart") return { ...cart, total: 360, version: 4 };
    throw Error("unexpected write");
  } } as Tools;
  return { state, calls, tools };
}

test("reload refresh intersects the original IDs with freshly eligible offers and preserves limits", async () => {
  const { state, calls, tools } = setup();
  const reply = await runChatTurn({ text: "refresh options" }, state, profile, tools);
  assert.deepEqual(reply.choices?.map(d => d.dish_id), ["D0102", "D0101"]);
  assert.deepEqual(state.choices, ["D0102", "D0101"]);
  assert.equal(reply.quantity, 2);
  assert.deepEqual(calls.map(c => c.name), ["view_cart", "search_restaurants"]);
  assert.equal(calls[1].args.max_total, 460);
  assert.deepEqual(calls[1].args.exclude_allergens, ["soy"]);
  state.unresolved = "limits";
  assert.equal((await runChatTurn({ text: "refresh options" }, state, profile, tools)).choices, undefined);
  assert.equal(state.unresolved, "limits");
});

test("stale displayed version prevents cart edits and preview; current selection uses exact ID and count", async () => {
  for (const text of ["add 2 D0102", "set D0102 to 2", "remove D0102", "clear cart", "checkout"]) {
    const { state, calls, tools } = setup();
    const reply = await runChatTurn(turn.parse({ text, revision: null, cartVersion: 2 }), state, profile, tools);
    assert.deepEqual(calls.map(c => c.name), ["view_cart"]);
    assert.equal(reply.cart?.version, 3);
    assert.match(reply.message, /changed/);
    assert.equal(reply.approval, undefined);
  }
  const { state, calls, tools } = setup();
  const result = await runChatTurn(turn.parse({ text: "add 2 D0102", revision: null, cartVersion: 3 }), state, profile, tools);
  assert.equal(result.cart?.total, 360);
  assert.equal(calls.at(-1)?.args.dish_id, "D0102");
  assert.equal(calls.at(-1)?.args.quantity, 2);
  assert.equal(calls.at(-1)?.args.expected_version, 3);
  assert.equal(calls.at(-1)?.args.max_total, 460);
});

test("reconciliation reads current cart and latest order without approving, replaying or clearing holds", async () => {
  const { state, calls, tools } = setup();
  state.unresolved = "limits";
  state.pending = { kind: "cancel", order: crypto.randomUUID(), nonce: crypto.randomUUID(),
    expires: new Date(Date.now() + 10000).toISOString() };
  const reply = await runChatTurn({ text: "review status", nonce: state.pending.nonce }, state, profile, tools);
  assert.deepEqual(calls.map(c => c.name), ["view_cart", "track_order"]);
  assert.equal(reply.order?.status, "ACCEPTED");
  assert.equal(reply.cart?.version, 3);
  assert.equal(state.pending, undefined);
  assert.equal(state.unresolved, "limits");
});

test("partial reconciliation cannot unlock ordering after a failed order lookup", async () => {
  const { state, tools, calls } = setup();
  const call = tools.call;
  tools.call = async (name, args) => {
    if (name === "track_order") throw Error("offline");
    return call(name, args);
  };
  const reply = await runChatTurn({ text: "review status" }, state, profile, tools);
  assert.equal(reply.uncertain, true);
  assert.deepEqual(calls.map(c => c.name), ["view_cart"]);
});

test("bounded reload context carries facts and holds without raw chat, trace, identity, nonce or approval", () => {
  const { state } = setup();
  state.preferences.query = "private";
  state.pending = { kind: "cancel", order: crypto.randomUUID(), nonce: crypto.randomUUID(),
    expires: new Date(Date.now() + 10000).toISOString() };
  const reply: Reply = { message: "private", address: "private", approval: state.pending, cart };
  for (let i = 0; i < 12; i++) workspace.recordActivity(state, reply, "local");
  const restored = workspace.project(memory.parse(JSON.parse(JSON.stringify(state))));
  assert.equal(restored.activity.length, 8);
  assert.equal(restored.preferences.max_total, 460);
  assert.equal(restored.needsReview, true);
  assert.equal(restored.canRefresh, false);
  assert.doesNotMatch(JSON.stringify(restored), /private|nonce|trace|pending|D0102|expires|address|order_id/);
  delete state.pending;
  assert.equal(workspace.project(state).canRefresh, true);
  state.unresolved = "search";
  assert.equal(workspace.project(state).hold, "search");
  assert.equal(workspace.project(state).canRefresh, false);
});
