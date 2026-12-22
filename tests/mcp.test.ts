import assert from "node:assert/strict";
import { test } from "node:test";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const url = new URL("http://127.0.0.1:3000/mcp");
const owner = { userId: "offline" };
const headers = { accept: "application/json, text/event-stream", "content-type": "application/json" };
const names = ["search_restaurants", "get_menu", "add_to_cart", "view_cart", "preview_order",
  "place_order", "track_order", "cancel_order"];

test("MCP route denies anonymous calls and checks the configured origin before dispatch", async t => {
  const { POST } = await import("../app/mcp/route.ts");
  const original = process.env.APP_URL;
  t.after(() => {
    if (original === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = original;
  });
  process.env.APP_URL = url.origin;
  const post = (origin: string) => POST(new Request(url, { method: "POST", headers: { ...headers, origin } }));
  for (const origin of ["null", "https://foreign.invalid", url.origin + ".other"]) {
    assert.equal((await post(origin)).status, 403);
  }
  const denied = await post(url.origin);
  assert.equal(denied.status, 401);
  assert.match(denied.headers.get("www-authenticate") ?? "", /^Bearer/);
  assert.match(denied.headers.get("cache-control") ?? "", /no-store/);
});

test("SDK protocol errors exclude authentication headers; caller session hints grant no state", async () => {
  const { dispatch } = await import("../lib/mcp/http.ts");
  const marker = "private-header-marker";
  const meta = {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
    "io.modelcontextprotocol/clientCapabilities": {},
  };
  const body = JSON.stringify({ jsonrpc: "2.0", id: 72, method: "tools/call",
    params: { name: "add_to_cart", arguments: null, _meta: meta } });
  for (const name of ["add_to_cart", "view_cart"]) {
    const response = await dispatch(new Request(url, { method: "POST", body, headers: {
      ...headers, authorization: `Bearer ${marker}`, "Mcp-Session-Id": marker,
      "Mcp-Protocol-Version": "2026-07-28", "Mcp-Method": "tools/call", "Mcp-Name": name,
    } }), owner);
    assert.ok(!response.headers.has("mcp-session-id"));
    const text = await response.text();
    assert.ok(!text.includes(marker));
    const rpc = JSON.parse(text);
    assert.equal(rpc.id, 72);
    assert.equal(rpc.error.code, name === "add_to_cart" ? -32602 : -32020);
  }
});

test("single, bounded UTF-8 envelopes only; malformed messages cannot reach commerce", async () => {
  const { dispatch } = await import("../lib/mcp/http.ts");
  const post = (body: BodyInit, extra = {}) => dispatch(new Request(url, {
    method: "POST", body, headers: { ...headers, ...extra },
  }), owner);
  const rpc = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.equal((await post(rpc, { accept: "application/json" })).status, 406);
  assert.equal((await post(rpc, { "content-type": "text/plain" })).status, 415);
  assert.equal((await post("x".repeat(32769))).status, 413);
  for (const [body, code] of [["{", -32700], [new Uint8Array([255]), -32700],
    ["null", -32600], ["{}", -32600], [`[${rpc}]`, -32600],
    ['{"jsonrpc":"2.0","method":"tools/call"}', -32600]] as const) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, code);
  }
});

for (const mode of ["legacy", "auto"] as const) {
  test(`SDK ${mode}: capability negotiation, strict tools, sanitized validation and protocol errors`, async t => {
    const { dispatch } = await import("../lib/mcp/http.ts");
    const client = new Client({ name: "offline", version: "1" }, { versionNegotiation: { mode } });
    t.after(() => client.close());
    const transport = new StreamableHTTPClientTransport(url, {
      fetch: (input, init) => dispatch(new Request(input, init), owner),
    });
    await client.connect(transport);
    assert.equal(client.getNegotiatedProtocolVersion(), mode === "legacy" ? "2025-11-25" : "2026-07-28");
    assert.equal(transport.sessionId, undefined);
    assert.ok(client.getServerCapabilities()?.tools);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), names);
    for (const tool of tools) {
      assert.ok(tool.description);
      assert.equal(tool.inputSchema.type, "object");
      assert.equal(tool.outputSchema?.type, "object");
      const read = ["search_restaurants", "get_menu", "view_cart", "track_order"].includes(tool.name);
      assert.equal(tool.annotations?.readOnlyHint, read);
      assert.equal(tool.annotations?.openWorldHint, false);
      assert.equal(tool.annotations?.destructiveHint, !read);
      assert.equal(tool.annotations?.idempotentHint, read || ["place_order", "cancel_order"].includes(tool.name));
      const result = await client.callTool({ name: tool.name, arguments: { user_id: "private-marker" } });
      assert.equal(result.isError, true);
      assert.ok(!JSON.stringify(result).includes("private-marker"));
      assert.equal(JSON.parse((result.content[0] as { text: string }).text).code, "INVALID_INPUT");
    }
    for (const name of ["missing", "constructor", "__proto__"]) {
      await assert.rejects(client.callTool({ name, arguments: {} }), { code: -32602 });
    }
  });
}
