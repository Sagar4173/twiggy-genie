import { sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { limits } from "../db/schema.ts";

// Shared across instances. MCP buckets are derived only from verified owner IDs.
export async function allowed(bucket: "eval" | "login" | "signup" | "inference" | `inference:${string}` |
  `mcp:${string}` | `chat:${string}` | `delegated:${string}`) {
  const max = bucket.startsWith("inference:") ? 5 : bucket === "inference" ? 15
    : bucket.startsWith("delegated:") ? 240 : bucket.startsWith("chat:") ? 24
    : bucket === "signup" ? 30 : bucket === "login" ? 60 : 120;
  return take(bucket, max, 60);
}

// Every attempt reserves the full 5,632-token allowance, including failures.
// Shared conditional writes fail closed. Partial reservations are never refunded.
export async function reserveTradeoff(owner: string, consume = take) {
  return await consume(`tradeoff:owner:${owner}`, 2, 86400) &&
    await consume("tradeoff:interval", 1, 70) &&
    await consume("tradeoff:global", 6, 86400);
}

async function take(bucket: string, max: number, seconds: number) {
  const reset = sql`now() + ${seconds} * interval '1 second'`;
  const expired = sql`${limits.resetsAt} <= now()`;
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

export async function readJson(request: Request, limit: number) {
  if (!request.body) return { status: 400 } as const;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      void reader.cancel().catch(() => {});
      return { status: 413 } as const;
    }
    chunks.push(value);
  }
  try {
    const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    return { status: 200, body } as const;
  } catch { return { status: 400 } as const; }
}
