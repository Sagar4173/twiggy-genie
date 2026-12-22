import { sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { database } from "../db/client.ts";
import { limits } from "../db/schema.ts";
import { appOrigin } from "./origin.ts";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export const invalid = () => json({ error: "Check the submitted fields." }, 400);
export const unauthorized = () => json({ error: "Sign in again." }, 401);

// A small shared ceiling across instances; never trust user-controlled forwarding headers.
async function allowed(bucket: "eval" | "login" | "signup") {
  const reset = sql`now() + interval '1 minute'`;
  const expired = sql`${limits.resetsAt} <= now()`;
  const max = { eval: 120, login: 60, signup: 30 }[bucket];
  const [row] = await database().insert(limits).values({ bucket, hits: 1, resetsAt: reset })
    .onConflictDoUpdate({
      target: limits.bucket,
      set: {
        hits: sql`case when ${expired} then 1 else ${limits.hits}+1 end`,
        resetsAt: sql`case when ${expired} then ${reset} else ${limits.resetsAt} end`,
      },
      setWhere: sql`${expired} or ${limits.hits} < ${max}`,
    }).returning({ hits: limits.hits });
  return !!row;
}

function sameOrigin(request: NextRequest) {
  const origin = appOrigin(process.env);
  return !!origin && request.headers.get("origin") === origin;
}

type Action = "eval" | "login" | "signup" | "logout" | "read" | "update" | "commerce";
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
      if (!request.body) return invalid();
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 8192) {
          void reader.cancel().catch(() => {});
          return json({ error: "Request too large." }, 413);
        }
        chunks.push(value);
      }
      let body: unknown;
      try {
        body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
      } catch { return invalid(); }
      if ((action === "eval" || action === "signup" || action === "login") && !await allowed(action)) {
        return json({ error: "Try again in a minute." }, 429);
      }
      return await handle(request, body);
    } catch {
      // No driver error, request payload or credential should reach logs or clients.
      return json({ error: "Service unavailable. Please try again." }, 503);
    }
  };
}
