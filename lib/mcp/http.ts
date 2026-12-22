import { createMcpHandler, isJSONRPCNotification, isJSONRPCRequest } from "@modelcontextprotocol/server";
import { readJson } from "../auth/requests.ts";
import { commerceServer } from "./tools.ts";

function malformed(code: number, message: string) {
  return Response.json({ jsonrpc: "2.0", error: { code, message } }, { status: 400 });
}

export async function dispatch(request: Request, owner: { userId: string }) {
  const media = (s: string) => s.split(";")[0].trim().toLowerCase();
  if (media(request.headers.get("content-type") ?? "") !== "application/json" ||
      request.headers.has("content-encoding")) return new Response(null, { status: 415 });
  const accept = request.headers.get("accept")?.split(",").map(media);
  if (!accept?.includes("application/json") || !accept.includes("text/event-stream")) {
    return new Response(null, { status: 406 });
  }
  const parsed = await readJson(request, 32768);
  if (parsed.status === 413) return new Response(null, { status: 413 });
  if (parsed.status !== 200) return malformed(-32700, "Parse error");
  const body = parsed.body;
  // One request per quota debit, even for older transports that support batches.
  if (!isJSONRPCRequest(body) && !(isJSONRPCNotification(body) && body.method.startsWith("notifications/"))) {
    return malformed(-32600, "Invalid Request");
  }
  const handler = createMcpHandler(() => commerceServer(owner), {
    legacy: "stateless", logger: {}, maxSubscriptions: 0,
  });
  return handler.fetch(request, { parsedBody: body });
}
