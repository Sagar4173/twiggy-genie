import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "./origin.ts";
import { allowed, readJson } from "./requests.ts";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export const invalid = () => json({ error: "Check the submitted fields." }, 400);
export const unauthorized = () => json({ error: "Sign in again." }, 401);

function sameOrigin(request: NextRequest) {
  const origin = appOrigin(process.env);
  return !!origin && request.headers.get("origin") === origin;
}

type Action = "eval" | "login" | "signup" | "logout" | "read" | "update" | "commerce" | "chat";
export function route(action: Action, handle: (request: NextRequest, body: unknown) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    try {
      if (request.nextUrl.search) return invalid();
      if (action === "read") return await handle(request, undefined);
      const bearerOnly = action === "commerce" && request.headers.has("authorization");
      if (action !== "eval" && !bearerOnly && !sameOrigin(request)) return json({ error: "Untrusted origin." }, 403);
      if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
        return json({ error: "Expected JSON." }, 415);
      }
      const parsed = await readJson(request, 8192);
      if (parsed.status === 413) return json({ error: "Request too large." }, 413);
      if (parsed.status !== 200) return invalid();
      if ((action === "eval" || action === "signup" || action === "login") && !await allowed(action)) {
        return json({ error: "Try again in a minute." }, 429);
      }
      return await handle(request, parsed.body);
    } catch {
      // No driver error, request payload or credential should reach logs or clients.
      return json({ error: "Service unavailable. Please try again." }, 503);
    }
  };
}
