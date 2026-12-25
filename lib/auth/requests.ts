import { sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { limits } from "../db/schema.ts";

// Shared across instances. MCP buckets are derived only from verified owner IDs.
export async function allowed(bucket: "eval" | "login" | "signup" |
  `mcp:${string}` | `chat:${string}` | `delegated:${string}`) {
  const max = bucket.startsWith("delegated:") ? 240 : bucket.startsWith("chat:") ? 24
    : bucket === "signup" ? 30 : bucket === "login" ? 60 : 120;
  return take(bucket, max, 60);
}

type Consume = (bucket: string, max: number, seconds: number) => Promise<boolean>;

// One committed hit reserves 5,632 tokens, including on abort, timeout or failure.
// Lock buckets in the same order everywhere. Never hold a transaction over fetch.
export async function reserveTradeoff(owner: string, consume?: Consume) {
  const reserve = async (takeSlot: Consume) =>
    await takeSlot(`tradeoff:owner:${owner}`, 2, 86400) &&
    await takeSlot("tradeoff:interval", 1, 70) &&
    await takeSlot("tradeoff:global", 6, 86400);
  if (consume) return reserve(consume);

  // Leave 70 s even after the 8 s provider deadline and up to 2 s for
  // the interval write, global check and commit. A late commit stays charged.
  let dispatchBy = 0;
  try {
    await database().transaction(async tx => {
      const admitted = await reserve((bucket, max, seconds) => {
        if (bucket === "tradeoff:interval") {
          dispatchBy = performance.now() + 2000;
          seconds += 10;
        }
        return take(bucket, max, seconds, tx);
      });
      if (!admitted) tx.rollback();
    });
    return performance.now() < dispatchBy;
  } catch { return false; }
}

async function take(bucket: string, max: number, seconds: number,
  db: Pick<ReturnType<typeof database>, "insert"> = database()) {
  const reset = sql`statement_timestamp() + ${seconds} * interval '1 second'`;
  const expired = sql`${limits.resetsAt} <= statement_timestamp()`;
  const [row] = await db.insert(limits).values({ bucket, hits: 1, resetsAt: reset })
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
