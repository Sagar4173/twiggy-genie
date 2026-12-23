import { authenticateBearer } from "../../lib/auth/identity.ts";
import { appOrigin } from "../../lib/auth/origin.ts";
import { allowed } from "../../lib/auth/requests.ts";
import { dispatch } from "../../lib/mcp/http.ts";
import { delegated } from "../../lib/agent/store.ts";

export const runtime = "nodejs";

function reject(status: number, headers: Record<string, string> = {}) {
  return new Response(null, { status, headers: { ...headers, "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  try {
    const origin = appOrigin(process.env);
    const supplied = request.headers.get("origin");
    if (!origin || (supplied !== null && supplied !== origin)) return reject(403);
    if (request.method !== "POST") return reject(405, { Allow: "POST" });
    if (new URL(request.url).search) return reject(400);
    const evaluator = await authenticateBearer(request.headers);
    const owner = evaluator ?? await delegated(request.headers);
    if (!owner) return reject(401, { "WWW-Authenticate": 'Bearer realm="twiggy"' });
    if (!await allowed(`${evaluator ? "mcp" : "delegated"}:${owner.userId}`)) return reject(429, { "Retry-After": "60" });
    const response = await dispatch(request, { userId: owner.userId });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    // Never log request headers, database diagnostics or tool arguments.
    return reject(503);
  }
}

export { POST as GET, POST as HEAD, POST as DELETE, POST as PUT, POST as PATCH, POST as OPTIONS };
