import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import type { Reply, Trace } from "../lib/agent/contracts.ts";
import { db, schema } from "./cloud.ts";
import { appendFileSync, mkdirSync } from "node:fs";

type Answer = { reply: Reply; revision: string; trace: Trace[]; source: string };
export function agentTests(origin: () => string) {
  async function shopper(budget = 500) {
    const email = `${randomUUID()}@example.invalid`;
    const profile = { budget, diet: "veg", city: "Bengaluru", address: "Simulator lane", allergens: [] };
    const headers = { Origin: origin(), "Content-Type": "application/json" };
    const credentials = { email, password: randomBytes(20).toString("hex") };
    const account = await fetch(origin() + "/api/auth/signup", {
      method: "POST", headers, body: JSON.stringify({ ...credentials, profile }),
    });
    assert.equal(account.status, 201);
    const Cookie = account.headers.get("set-cookie")!.split(";")[0];
    const { rows: [{ id }] } = await db.pool.query("select id from users where email=$1", [email]);
    const send = (body: object, extra = {}) => fetch(origin() + "/api/chat", {
      method: "POST", headers: { ...headers, Cookie, ...extra }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });
    let revision: string | null = null;
    let nonce: string | undefined;
    const body = (text: string) => ({ text, revision, nonce });
    async function read(response: Response) {
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /ndjson/);
      const raw = await response.text();
      assert.ok(!raw.includes(Cookie) && !/confirmation_id|session_digest|Bearer |description"/.test(raw));
      const events = raw.trim().split("\n").map(line => JSON.parse(line));
      assert.ok(events[0].progress);
      const { reply, trace, revision: next, source } = events.at(-1) as Answer;
      assert.ok(reply, "Expected a final chat event");
      assert.equal(source, "local");
      assert.ok(trace.length <= 8);
      revision = next;
      nonce = reply.approval?.nonce;
      mkdirSync(`test-results/${schema}`, { recursive: true });
      appendFileSync(`test-results/${schema}/turns.jsonl`, JSON.stringify({
        source, trace, stage: reply.approval?.kind, cartTotal: reply.cart?.total, status: reply.order?.status,
      }) + "\n");
      return reply;
    }
    const turn = async (text: string) => read(await send(body(text)));
    const count = async () => (await db.pool.query("select count(*)::int n from orders where user_id=$1", [id])).rows[0].n;
    const login = async () => {
      const response = await fetch(origin() + "/api/auth/login", { method: "POST", headers, body: JSON.stringify(credentials) });
      assert.ok(response.ok);
      return response.headers.get("set-cookie")!.split(";")[0];
    };
    return { turn, body, read, send, count, id, Cookie, headers, login };
  }

  test("Genie: real menu, duplicate names, cart parity, rejection, stale message, race, tracking and cancellation", async () => {
    const a = await shopper();
    assert.match((await a.turn("make it two")).message, /\?/);
    const menu = await a.turn("menu R001");
    assert.ok(menu.choices?.every(d => d.restaurant_id === "R001"));
    const added = await a.turn("add D0004");
    assert.equal(added.cart?.total, 286);
    const rest = await fetch(origin() + "/api/commerce/cart", { headers: { Cookie: a.Cookie } });
    assert.deepEqual(await rest.json(), added.cart);
    assert.equal((await a.turn("swap it for D0003")).cart?.total, 343);
    const preview = await a.turn("checkout");
    assert.equal(preview.address, "Simulator lane");
    assert.equal(preview.approval?.kind, "checkout");
    assert.ok(preview.cart?.eta_minutes);
    const stale = a.body("yes");
    await a.turn("no");
    assert.equal((await a.send(stale)).status, 409);
    await a.turn("preview");
    await a.turn("yes but wait");
    await a.turn("yes");
    assert.equal(await a.count(), 0);
    await a.turn("checkout");
    const responses = await Promise.all([a.send(a.body("yes")), a.send(a.body("yes"))]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    const result = await a.read(responses.find(r => r.ok)!);
    assert.equal(result.order?.total, 343);
    assert.equal(await a.count(), 1);
    assert.equal((await a.turn("track")).order?.order_id, result.order?.order_id);
    assert.equal((await a.turn("cancel my order")).approval?.kind, "cancel");
    assert.equal((await a.turn("confirm cancellation")).order?.status, "CANCELLED");
    assert.ok((await db.pool.query("select cancelled_at from orders where user_id=$1", [a.id])).rows[0].cancelled_at);
  });

  test("Genie: above ₹2000 and saved budget, two independent approvals, duplicate cannot advance", async () => {
    const a = await shopper(400);
    assert.equal((await a.turn("add 7 D0003")).cart?.total, 2401);
    const preview = await a.turn("checkout");
    assert.equal(await a.count(), 0);
    const first = a.body("yes");
    const challenge = await a.turn("yes");
    assert.equal(challenge.approval?.kind, "extra");
    assert.notEqual(challenge.approval?.nonce, preview.approval?.nonce);
    assert.equal(challenge.cart?.total, 2401);
    assert.equal((await a.send(first)).status, 409);
    assert.equal(await a.count(), 0);
    assert.equal((await a.turn("confirm total")).order?.total, 2401);
    assert.equal(await a.count(), 1);
    await a.turn("add 2 D0004");
    await a.turn("preview");
    assert.equal((await a.turn("haan")).approval?.kind, "extra");
    await a.turn("yes");
    assert.equal(await a.count(), 1);
  });

  test("Genie: foreign owner, origin, selectors, edited cart, expiry and logout fail closed", async () => {
    const a = await shopper(), b = await shopper();
    assert.equal((await a.send({ ...a.body("cart"), userId: b.id })).status, 400);
    assert.equal((await a.send(a.body("cart"), { Origin: "https://example.invalid" })).status, 403);
    assert.equal((await a.send(a.body("cart"), { Cookie: "" })).status, 401);
    await a.turn("add D0004");
    await a.turn("preview");
    assert.equal((await b.send(a.body("yes"))).status, 409);
    assert.deepEqual((await b.turn("cart")).cart?.items, []);
    await a.turn("make it two");
    await a.turn("yes");
    await a.turn("preview");
    await db.pool.query("update order_previews set expires_at=now()-interval '1 second' where user_id=$1", [a.id]);
    assert.equal((await a.turn("yes")).order, undefined);
    assert.equal(await a.count(), 0);
    assert.equal(await b.count(), 0);
    await a.turn("make it one");
    await a.turn("preview");
    const old = a.body("yes");
    const logout = await fetch(origin() + "/api/auth/logout", { method: "POST", headers: { ...a.headers, Cookie: a.Cookie }, body: "{}" });
    assert.ok(logout.ok);
    assert.equal((await a.send(a.body("cart"))).status, 401);
    const signedIn = await a.login();
    assert.equal((await a.read(await a.send(old, { Cookie: signedIn }))).order, undefined);
    assert.equal(await a.count(), 0);
    const { rows } = await db.pool.query("select delegation,session_digest from conversations where user_id=$1", [a.id]);
    assert.deepEqual(rows[0], { delegation: null, session_digest: null });
  });

  test("Genie: multi-turn restrictions, closed and injected menus, genuine alternatives and unknown allergy", async () => {
    const a = await shopper();
    assert.match((await a.turn("menu R013")).message, /closed/);
    assert.equal((await a.turn("menu R007")).restaurants?.[0].restaurant_id, "R007");
    const missing = await a.turn("order from Imaginary Cafe 77");
    assert.match(missing.message, /no exact/i);
    assert.ok(missing.choices?.length);
    await a.turn("new request");
    const results = await a.turn("vegetarian, no peanuts under 300");
    assert.ok(results.choices?.length);
    assert.ok(results.choices?.every(d => d.price <= 300 && !d.allergens.includes("peanut")));
    assert.equal((await a.turn("add D0010")).cart?.items.length, 0);
    assert.equal((await a.turn("add D0004")).cart?.total, 286);
    assert.equal((await a.turn("make it two")).cart?.total, 286);
    await a.turn("allergic to fish");
    assert.match((await a.turn("checkout")).message, /cannot verify/);
    assert.equal(await a.count(), 0);
    const { rows } = await db.pool.query("select quantity,dish_id from cart_items where user_id=$1", [a.id]);
    assert.deepEqual(rows, [{ quantity: 1, dish_id: "D0004" }]);
  });

  test("Genie: signed-in revision and shortlist survive reload, isolated from a second shopper", async () => {
    const a = await shopper(), b = await shopper();
    const load = (Cookie: string) => fetch(origin() + "/api/chat", { headers: { Cookie } });
    assert.equal((await load("")).status, 401);
    const result = await a.turn("vegetarian, no peanuts under 300");
    assert.equal(result.kind, "matches");
    assert.ok(result.choices?.length);
    const follow = await a.turn("for the train");
    assert.deepEqual(follow.choices?.map(d => d.dish_id), result.choices.map(d => d.dish_id));
    assert.equal(follow.comparison, undefined);
    assert.equal(follow.approval, undefined);
    const resumed = await (await load(a.Cookie)).json();
    assert.deepEqual(resumed, { revision: a.body("").revision, inference: false });
    assert.deepEqual(await (await load(b.Cookie)).json(), { revision: null, inference: false });
    const saved = await db.pool.query("select state from conversations where user_id=$1", [a.id]);
    assert.deepEqual(saved.rows[0].state.choices, result.choices.map(d => d.dish_id));
    assert.deepEqual(saved.rows[0].state.preferences.exclude_allergens, ["peanut"]);
    assert.equal(saved.rows[0].state.preferences.max_total, 300);
    assert.equal((await b.turn("cart")).cart?.items.length, 0);
    const selected = await a.read(await a.send({ revision: resumed.revision, text: "add first" }));
    assert.equal(selected.cart?.items[0].dish_id, result.choices[0].dish_id);
    assert.equal(await a.count(), 0);
    assert.equal((await b.turn("cart")).cart?.items.length, 0);
  });

  test("Genie: constrained Hinglish selection, original IDs and allergy follow-up block a previously valid checkout", async () => {
    const a = await shopper(500);
    const result = await a.turn("Mujhe teekha veg khana chahiye ₹300 ke andar, bina moongphali, within 30 minutes");
    assert.ok(result.choices?.length);
    assert.ok(result.choices.every(d => d.spice_level >= 4 && d.veg_type === "veg" && d.eta_minutes <= 30 &&
      !d.allergens.includes("peanut") && d.price <= 300));
    const item = result.choices[0];
    const cart = await a.turn("add the first one");
    assert.equal(cart.cart?.items[0].dish_id, item.dish_id);
    assert.equal(cart.cart?.total, item.price);
    assert.equal((await a.turn("checkout")).approval?.kind, "checkout");
    const old = a.body("yes");
    await a.turn("I cannot eat sesame");
    assert.equal((await a.send(old)).status, 409);
    assert.equal((await a.turn("checkout")).approval, undefined);
    assert.equal(await a.count(), 0);
    const { rows } = await db.pool.query("select limits from carts where user_id=$1", [a.id]);
    assert.equal(rows[0].limits.max_total, 300);
    assert.equal(rows[0].limits.max_eta_minutes, 30);
    assert.deepEqual(rows[0].limits.exclude_allergens, ["peanut"]);
  });
}
