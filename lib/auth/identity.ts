import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { sealData, unsealData } from "iron-session";
import type { NextRequest, NextResponse } from "next/server";
import { database } from "../db/client.ts";
import { profiles, tokens, users } from "../db/schema.ts";
import type { Profile } from "./validation.ts";
import { hashPassword, matchesPassword } from "./password.ts";
import { appOrigin } from "./origin.ts";

const ttl = { web: 86400, eval: 3600 };
const cookie = "twiggy_session";
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function sealOptions() {
  const password = process.env.AUTH_SECRET;
  if (!password || !/^[0-9a-f]{64}$/i.test(password)) throw new Error("Invalid session configuration");
  return { password, ttl: ttl.web };
}

function newToken(kind: keyof typeof ttl) {
  const raw = randomBytes(32).toString("hex");
  return {
    raw,
    record: { digest: digest(raw), expiresAt: new Date(Date.now() + ttl[kind] * 1000) },
  };
}

type Login = { email: string; password: string };

export async function register(profile: Profile, login?: Login) {
  const account = login
    ? { kind: "web" as const, email: login.email, passwordHash: await hashPassword(login.password) }
    : { kind: "eval" as const };
  const token = newToken(account.kind);
  const result = login ? await sealData({ handle: token.raw }, sealOptions()) : token.raw;
  return database().transaction(async tx => {
    const [user] = await tx.insert(users).values(account).onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) return null;
    await tx.insert(profiles).values({ ...profile, userId: user.id });
    await tx.insert(tokens).values({ userId: user.id, ...token.record });
    return result;
  });
}

export async function signIn({ email, password }: Login) {
  const db = database();
  const [user] = await db.select({ id: users.id, hash: users.passwordHash }).from(users)
    .where(and(eq(users.kind, "web"), eq(users.email, email)));
  if (!await matchesPassword(password, user?.hash ?? null) || !user) return null;
  const token = newToken("web");
  const sealed = await sealData({ handle: token.raw }, sealOptions());
  await db.insert(tokens).values({ userId: user.id, ...token.record });
  return sealed;
}

export function setSession(response: NextResponse, value: string) {
  response.cookies.set(cookie, value, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: value ? ttl.web : 0,
    secure: appOrigin(process.env)?.startsWith("https://") ?? true,
  });
  return response;
}

async function lookup(handle: string, kind: keyof typeof ttl) {
  if (!/^[a-f0-9]{64}$/.test(handle)) return null;
  const [identity] = await database().select({ userId: tokens.userId, tokenDigest: tokens.digest })
    .from(tokens).innerJoin(users, eq(tokens.userId, users.id))
    .where(and(eq(tokens.digest, digest(handle)), isNull(tokens.revokedAt),
      gt(tokens.expiresAt, sql`now()`), eq(users.kind, kind)));
  return identity ?? null;
}

export async function authenticateBearer(headers: Headers) {
  const match = /^Bearer ([a-f0-9]{64})$/i.exec(headers.get("authorization") ?? "");
  return match ? lookup(match[1], "eval") : null;
}

export async function authenticateWeb(request: NextRequest) {
  if (request.headers.has("authorization")) return null;
  const value = request.cookies.get(cookie)?.value;
  // iron-session treats everything after "~" as inert version metadata.
  if (!value || !/^[^~]+~\d+$/.test(value)) return null;
  const { handle } = await unsealData<{ handle?: string }>(value, sealOptions());
  return handle ? lookup(handle, "web") : null;
}

type Identity = NonNullable<Awaited<ReturnType<typeof lookup>>>;

export async function revoke(identity: Identity) {
  await database().update(tokens).set({ revokedAt: new Date() })
    .where(and(eq(tokens.digest, identity.tokenDigest), eq(tokens.userId, identity.userId)));
}

export async function ownProfile(identity: Identity, update?: Profile) {
  const db = database();
  const owned = eq(profiles.userId, identity.userId);
  const [row] = update
    ? await db.update(profiles).set({ ...update, version: sql`${profiles.version} + 1` }).where(owned).returning()
    : await db.select().from(profiles).where(owned);
  if (!row) throw new Error("Missing profile");
  return {
    city: row.city, address: row.address, diet: row.diet,
    allergens: row.allergens, budget: row.defaultBudget / 100,
  };
}
