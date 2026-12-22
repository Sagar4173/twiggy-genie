import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { outputs } from "../lib/mcp/outputs.ts";
import { db } from "./cloud.ts";

const profile = { city: "Bengaluru", diet: "nonveg", allergens: [], budget: 2000 };
const query = (sql: string, values: unknown[] = []) => db.pool.query(sql, values);
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const confirm = (confirmation_id: string) => ({ confirmation_id, confirmed: true });
const line = { dish_id: "D0003" };
const list = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });

export function mcpTests(origin: () => string) {
  async function issue(overrides = {}) {
    const response = await fetch(origin() + "/api/eval/token", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...profile, ...overrides }), redirect: "error", signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, 200);
    const { token } = await response.json();
    assert.ok(typeof token === "string" && /^[0-9a-f]{64}$/.test(token));
    return token;
  }

  async function connect(t: TestContext, overrides = {}, mode: "legacy" | "auto" = "auto") {
    const token = await issue(overrides);
    const client = new Client({ name: "twiggy-test", version: "1" }, { versionNegotiation: { mode } });
    t.after(() => client.close());
    const transport = new StreamableHTTPClientTransport(new URL("/mcp", origin()), {
      requestInit: { headers: { Authorization: `Bearer ${token}` }, redirect: "error" },
    });
    await client.connect(transport);
    assert.equal(client.getNegotiatedProtocolVersion(), mode === "legacy" ? "2025-11-25" : "2026-07-28");
    assert.ok(client.getServerCapabilities()?.tools);
    assert.equal(transport.sessionId, undefined);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), Object.keys(outputs));
    type Name = keyof typeof outputs;
    async function invoke(name: Name, args = {}) {
      const result = await client.callTool({ name, arguments: args });
      assert.ok(!JSON.stringify(result).includes(token));
      const block = result.content[0];
      assert.ok(block.type === "text");
      const data = JSON.parse(block.text);
      if (result.isError) return { ok: false, data };
      assert.ok(outputs[name].safeParse(result.structuredContent).success, `${name} output`);
      assert.ok(JSON.stringify(result.structuredContent) === JSON.stringify(data));
      return { ok: true, data };
    }
    return {
      invoke,
      async call(name: Name, args = {}) {
        const { ok, data } = await invoke(name, args);
        assert.ok(ok, `${name}: ${data.code}`);
        return data;
      },
      async denied(name: Name, args: object, code: string) {
        const { ok, data } = await invoke(name, args);
        assert.ok(!ok, `Expected ${name} refusal`);
        assert.equal(data.code, code);
        assert.deepEqual(Object.keys(data), ["code", "message"]);
      },
    };
  }

  test("MCP smoke: fresh bearer, both SDK negotiations, discovery and original menu over HTTP", async t => {
    for (const mode of ["legacy", "auto"] as const) {
      const api = await connect(t, {}, mode);
      const menu = await api.call("get_menu", { restaurant_id: "R001" });
      assert.equal(menu.dishes.length, 25);
      assert.equal(menu.dishes[0].dish_id, "D0001");
    }
  });

  async function raw(token = "", body = list, headers = {}, method = "POST", suffix = "") {
    const response = await fetch(origin() + "/mcp" + suffix, {
      method, body: method === "POST" ? body : undefined, redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream",
        ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    });
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.ok(!response.headers.has("mcp-session-id") && !response.headers.has("set-cookie"));
    const text = await response.text();
    assert.ok(!token || !text.includes(token));
    return { status: response.status, headers: response.headers, text };
  }

  test("MCP transport: bearer only, repeated verification, expiration, revocation and per-owner cap", async () => {
    const a = await issue(), b = await issue();
    assert.ok(a !== b);
    for (const token of ["", "invalid", "a".repeat(64)]) {
      const result = await raw(token);
      assert.equal(result.status, 401);
      assert.match(result.headers.get("www-authenticate") ?? "", /^Bearer/);
    }
    assert.equal((await raw("", list, { Cookie: "twiggy_session=unused" })).status, 401);
    assert.equal((await raw(a, list, { Origin: origin() })).status, 200);
    await query(`update request_limits set hits=120, resets_at=now()+interval '1 minute'
      where bucket=(select 'mcp:'||user_id from access_tokens where digest=$1)`, [digest(a)]);
    assert.equal((await raw(a)).status, 429);
    assert.equal((await raw(b)).status, 200);
    await query("update access_tokens set expires_at=now() where digest=$1", [digest(a)]);
    await query("update access_tokens set revoked_at=now() where digest=$1", [digest(b)]);
    const body = JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call",
      params: { name: "add_to_cart", arguments: line } });
    for (const token of [a, b]) assert.equal((await raw(token, body)).status, 401);
    assert.equal((await query(`select * from carts join access_tokens using(user_id)
      where digest=any($1)`, [[digest(a), digest(b)]])).rowCount, 0);
  });

  test("MCP transport: methods, origins, malformed frames, version, notification and header mismatch", async () => {
    const token = await issue();
    for (const method of ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "DELETE"]) {
      const res = await raw(token, list, {}, method);
      assert.equal(res.status, 405);
      assert.equal(res.headers.get("allow"), "POST");
    }
    assert.equal((await raw(token, list, { Origin: "https://foreign.invalid" })).status, 403);
    assert.equal((await raw(token, list, {}, "POST", "?user_id=ignored")).status, 400);
    assert.equal((await raw(token, list, { Accept: "application/json" })).status, 406);
    assert.equal((await raw(token, list, { "Content-Type": "text/plain" })).status, 415);
    assert.equal((await raw(token, "x".repeat(32769))).status, 413);
    assert.equal((await raw(token, list, { "MCP-Protocol-Version": "2099-01-01" })).status, 400);
    const notify = await raw(token, JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
    assert.equal(notify.status, 202);
    assert.equal(notify.text, "");
    const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
      "io.modelcontextprotocol/clientCapabilities": {} };
    const rpc = JSON.stringify({ jsonrpc: "2.0", id: 8, method: "tools/call",
      params: { name: "add_to_cart", arguments: line, _meta: meta } });
    const modern = { "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": "tools/call", "Mcp-Name": "view_cart" };
    for (const [body, headers, code] of [["{", {}, -32700], [`[${rpc}]`, {}, -32600],
      ["{}", {}, -32600], [rpc, modern, -32020]] as const) {
      const res = await raw(token, body, headers);
      assert.equal(res.status, 400);
      assert.equal(JSON.parse(res.text).error.code, code);
    }
    const unknown = await raw(token, JSON.stringify({ jsonrpc: "2.0", id: 9, method: "unknown",
      params: { _meta: meta } }), { "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": "unknown" });
    assert.equal(JSON.parse(unknown.text).error.code, -32601);
    assert.equal(JSON.parse(unknown.text).id, 9);
  });

  test("MCP discovery, injection exclusion, invalid selectors, food safety, closed and absent IDs", async t => {
    const api = await connect(t, { diet: "jain", allergens: ["groundnut"] });
    const search = await api.call("search_restaurants", { query: "rava upma", max_price: 300, dish_id: "D0004" });
    assert.equal(search.count, 1);
    assert.equal(search.restaurants[0].dishes[0].price, 286);
    await api.denied("search_restaurants", { limit: 21 }, "INVALID_INPUT");
    await api.denied("get_menu", { restaurant_id: "R999" }, "RESTAURANT_NOT_FOUND");
    await api.denied("add_to_cart", { dish_id: "D9999" }, "DISH_NOT_FOUND");
    await api.denied("add_to_cart", { dish_id: "D0301" }, "RESTAURANT_CLOSED");
    await api.denied("add_to_cart", { dish_id: "D0026" }, "WRONG_CITY");
    for (const dish_id of ["D0001", "D0002", "D0010"]) {
      await api.denied("add_to_cart", { dish_id, diet: "nonveg" }, "FOOD_CONFLICT");
    }
    for (const patch of [{ quantity: 0 }, { quantity: "2" }, { price: 1 }, { user_id: randomUUID() },
      { operation: "swap" }, { operation: "clear" }, { address: "redirect" }, { confirmed: true }]) {
      await api.denied("add_to_cart", { ...line, ...patch }, "INVALID_INPUT");
    }
    assert.equal((await api.call("view_cart")).total, 0);
    const unknown = await connect(t, { allergens: ["fish"] });
    await unknown.denied("add_to_cart", line, "ALLERGY_UNVERIFIED");
    const pune = await connect(t, { city: "Pune" });
    for (const restaurant_id of ["R007", "R023", "R041"]) {
      const menu = await (restaurant_id === "R007" ? api : pune).call("get_menu", { restaurant_id });
      assert.ok(!JSON.stringify(menu).includes("description"));
    }
    await pune.call("add_to_cart", { dish_id: "D0551" });
    const preview = await pune.call("preview_order");
    await pune.denied("place_order", { confirmation_id: preview.confirmation_id }, "INVALID_INPUT");
    await pune.denied("place_order", { ...confirm(preview.confirmation_id), address: "redirect" }, "INVALID_INPUT");
    const { rows: [state] } = await query("select address, consumed_at from order_previews where id=$1",
      [preview.confirmation_id]);
    assert.equal(state.address, "Pune city centre");
    assert.equal(state.consumed_at, null);
  });

  test("MCP edits, hard limits, missing, expired and stale approvals", async t => {
    const api = await connect(t);
    await api.denied("preview_order", {}, "EMPTY_CART");
    await api.call("add_to_cart", line);
    await api.denied("place_order", { confirmed: true }, "INVALID_INPUT");
    await api.denied("place_order", confirm(randomUUID()), "CONFIRMATION_NOT_FOUND");
    const expired = confirm((await api.call("preview_order")).confirmation_id);
    await query("update order_previews set expires_at=now() where id=$1", [expired.confirmation_id]);
    await api.denied("place_order", expired, "CONFIRMATION_EXPIRED");
    const stale = confirm((await api.call("preview_order")).confirmation_id);
    await api.call("add_to_cart", { ...line, operation: "set", quantity: 2 });
    await api.denied("place_order", stale, "STALE_CONFIRMATION");
    const approval = confirm((await api.call("preview_order")).confirmation_id);
    await api.denied("preview_order", { max_total: 685.99 }, "BUDGET_EXCEEDED");
    await api.denied("place_order", approval, "STALE_CONFIRMATION");
    await api.denied("preview_order", {}, "BUDGET_EXCEEDED");
    const swapped = await api.call("add_to_cart", { ...line, operation: "swap", replacement_id: "D0004" });
    assert.equal(swapped.total, 572);
    await api.call("add_to_cart", { operation: "remove", dish_id: "D0004" });
    await api.call("add_to_cart", { dish_id: "D0001" });
    assert.equal((await api.call("add_to_cart", { operation: "clear" })).total, 0);
  });

  test("MCP ownership, concurrent checkout, replay, tracking and cancellation across protocol versions", async t => {
    const a = await connect(t), b = await connect(t, {}, "legacy");
    await a.call("add_to_cart", line);
    assert.equal((await b.call("view_cart")).total, 0);
    const body = confirm((await a.call("preview_order")).confirmation_id);
    await b.denied("place_order", body, "CONFIRMATION_NOT_FOUND");
    await a.denied("place_order", { ...body, confirmed: false }, "INVALID_INPUT");
    const race = await Promise.all(Array.from({ length: 10 }, () => a.invoke("place_order", body)));
    const receipts = race.filter(r => r.ok).map(r => r.data);
    assert.equal(receipts.length, 1);
    assert.ok(race.every(r => r.ok || r.data.code === "CONFIRMATION_USED"));
    const order = { order_id: receipts[0].order_id };
    assert.equal(receipts[0].status, "PLACED");
    assert.equal((await query("select * from orders where confirmation_id=$1", [body.confirmation_id])).rowCount, 1);
    await b.denied("track_order", order, "ORDER_NOT_FOUND");
    await b.denied("cancel_order", order, "ORDER_NOT_FOUND");
    assert.equal((await a.call("track_order", order)).total, 343);
    assert.equal((await a.call("cancel_order", order)).status, "CANCELLED");
    await a.denied("cancel_order", order, "CANNOT_CANCEL");
    await a.denied("place_order", body, "CONFIRMATION_USED");
    assert.equal((await a.call("view_cart")).total, 0);
  });

  test("MCP high-value challenge binds the second approval and exact amount", async t => {
    const api = await connect(t, { budget: 5000 }, "legacy");
    await api.call("add_to_cart", { ...line, quantity: 7 });
    const preview = await api.call("preview_order");
    assert.equal(preview.requires_additional_confirmation, true);
    const body = confirm(preview.confirmation_id);
    await api.denied("place_order", { ...body, additional: { confirmation_id: randomUUID(), total: 2401 } },
      "INVALID_SECOND_APPROVAL");
    const challenge = await api.call("place_order", body);
    assert.equal(challenge.status, "ADDITIONAL_CONFIRMATION_REQUIRED");
    assert.equal(challenge.total, 2401);
    const additional = { confirmation_id: challenge.additional_confirmation_id, total: 2401 };
    await api.denied("place_order", body, "SECOND_APPROVAL_PENDING");
    await api.denied("place_order", { ...body, additional: { ...additional, total: 2400 } }, "INVALID_SECOND_APPROVAL");
    assert.equal((await query("select * from orders where confirmation_id=$1", [body.confirmation_id])).rowCount, 0);
    const receipt = await api.call("place_order", { ...body, additional });
    assert.equal(receipt.total, 2401);
    await api.denied("place_order", { ...body, additional }, "CONFIRMATION_USED");
  });

  test("MCP failed order-item insert: sanitized error, unspent preview and intact cart", async t => {
    const api = await connect(t);
    await api.call("add_to_cart", line);
    const body = confirm((await api.call("preview_order")).confirmation_id);
    await query("alter table order_items add constraint simulate_mcp_failure check(false) not valid");
    try {
      await api.denied("place_order", body, "SERVICE_UNAVAILABLE");
      const result = await query(`select consumed_at, o.id from order_previews p left join orders o
        on o.confirmation_id=p.id where p.id=$1`, [body.confirmation_id]);
      assert.deepEqual(result.rows, [{ consumed_at: null, id: null }]);
      assert.equal((await api.call("view_cart")).total, 343);
    } finally { await query("alter table order_items drop constraint simulate_mcp_failure"); }
  });
}
