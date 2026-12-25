import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { conversations as chats, orders, previews, tokens, users } from "../db/schema.ts";
import { memory, type State } from "./contracts.ts";
import { project } from "./workspace.ts";

const digest = (raw: string) => createHash("sha256").update(raw).digest("hex");
type Owner = { userId: string; tokenDigest: string };

export async function delegated(headers: Headers) {
  const match = /^Bearer genie\.([a-f0-9]{64})$/.exec(headers.get("authorization") ?? "");
  if (!match) return null;
  const [row] = await database().select({ userId: chats.userId }).from(chats)
    .innerJoin(tokens, and(eq(chats.sessionDigest, tokens.digest), eq(chats.userId, tokens.userId)))
    .innerJoin(users, eq(users.id, tokens.userId))
    .where(and(eq(chats.delegation, digest(match[1])), gt(chats.leaseUntil, sql`clock_timestamp()`),
      eq(users.kind, "web"), isNull(tokens.revokedAt), gt(tokens.expiresAt, sql`clock_timestamp()`)));
  return row ?? null;
}

export async function resume(userId: string, detailed: boolean) {
  const [row] = await database().select({ revision: chats.revision, state: chats.state,
    interrupted: sql<boolean>`${chats.delegation} is not null` }).from(chats).where(eq(chats.userId, userId));
  return { revision: row?.revision ?? null,
    workspace: detailed ? project(memory.parse(row?.state ?? {}), row?.interrupted) : undefined };
}

// Compare-and-set instead of holding a connection or row lock during inference and HTTP.
export async function claim(owner: Owner, expected: string | null) {
  const db = database();
  const { userId, tokenDigest } = owner;
  const owned = eq(chats.userId, userId);
  const [old] = await db.select().from(chats).where(owned);
  if ((old?.revision ?? null) !== expected) return;
  const state = memory.parse(old?.state ?? {});
  const raw = randomBytes(32).toString("hex");
  const revision = randomUUID();
  const changes = { revision, sessionDigest: tokenDigest, delegation: digest(raw),
    leaseUntil: sql`clock_timestamp() + interval '55 seconds'` };
  const claimed = expected
    ? await db.update(chats).set(changes).where(and(owned, eq(chats.revision, expected),
      or(isNull(chats.leaseUntil), sql`${chats.leaseUntil} <= clock_timestamp()`))).returning({ revision: chats.revision })
    : await db.insert(chats).values({ ...changes, userId, state }).onConflictDoNothing().returning({ revision: chats.revision });
  if (!claimed.length) return;
  // A crashed worker may have written to commerce before persisting the conversation.
  if (old?.delegation || old?.sessionDigest !== tokenDigest) delete state.pending;
  return {
    state, interrupted: !!old?.delegation, bearer: `genie.${raw}`,
    async finish(next: State) {
      const [done] = await db.update(chats).set({ state: memory.parse(next), delegation: null,
        leaseUntil: null, sessionDigest: next.pending ? tokenDigest : null, revision: randomUUID() })
        .where(and(owned, eq(chats.revision, revision))).returning({ revision: chats.revision });
      if (!done) throw Error("Conversation changed");
      return done.revision;
    },
  };
}

// Resolve metadata omitted from the public tools. Commerce still acts through MCP.
export function metadata(userId: string) {
  return {
    async address(confirmation: string) {
      const [row] = await database().select({ address: previews.address }).from(previews)
        .where(and(eq(previews.userId, userId), eq(previews.id, confirmation), isNull(previews.consumedAt)));
      if (!row) throw Error("Preview unavailable");
      return row.address;
    },
    async orderId(confirmation?: string) {
      const [row] = await database().select({ id: orders.id }).from(orders)
        .where(and(eq(orders.userId, userId), confirmation ? eq(orders.confirmationId, confirmation) : undefined))
        .orderBy(desc(orders.placedAt)).limit(1);
      return row?.id;
    },
  };
}
