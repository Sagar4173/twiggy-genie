import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, test } from "node:test";
import { createHash, randomBytes } from "node:crypto";
import { db, prepare, schema, startApp } from "./cloud.ts";
import { matchesPassword } from "../lib/auth/password.ts";
import { commerceTests } from "./commerce-live.ts";
import { mcpTests } from "./mcp-live.ts";
import { agentTests } from "./agent-live.ts";

let app: Awaited<ReturnType<typeof startApp>>;
after(async () => { await app?.stop(); });

test("fresh schema: migrations and seed twice, exact ZIP round trip and FK", async () => {
  await prepare("migrate");
  await prepare("migrate");
  const { rows: [scope] } = await db.pool.query(`
    SELECT current_schema() AS active,
      (SELECT count(*)::int FROM __drizzle_migrations) AS journal,
      (SELECT count(*)::int FROM pg_type WHERE typnamespace = current_schema()::regnamespace
        AND typname IN ('diet', 'channel') AND typtype = 'e') AS enums,
      (SELECT count(*)::int FROM pg_constraint c JOIN pg_class r ON r.oid = c.confrelid
        WHERE c.contype = 'f' AND c.connamespace = current_schema()::regnamespace
        AND r.relnamespace = c.connamespace) AS local_fks`);
  assert.deepEqual(scope, { active: schema, journal: 3, enums: 2, local_fks: 12 });
  assert.equal((await db.pool.query(`select count(*)::int as n from pg_constraint
    where contype='f' and connamespace=current_schema()::regnamespace`)).rows[0].n, 12);
  const original = (name: string) => JSON.parse(execFileSync("python", ["-c",
    `import zipfile,sys; sys.stdout.buffer.write(zipfile.ZipFile('data/twiggy_genie_v1.zip').read('twiggy_genie_v1/${name}.json'))`,
  ], { encoding: "utf8", maxBuffer: 4_000_000 }));
  const restaurants = original("restaurants");
  const dishes = original("dishes");
  for (let pass = 1; pass <= 2; pass++) {
    await prepare("seed");
    const rs = (await db.pool.query("select * from restaurants order by id")).rows;
    const ds = (await db.pool.query("select * from dishes order by id")).rows;
    assert.equal(rs.length, 120);
    assert.equal(ds.length, 3000);
    rs.forEach((row, i) => {
      assert.equal(row.id, `R${String(i + 1).padStart(3, "0")}`);
      assert.deepEqual(row, restaurants[i]);
    });
    ds.forEach(({ price_paise, ...row }, i) => {
      assert.equal(row.id, `D${String(i + 1).padStart(4, "0")}`);
      assert.deepEqual({ ...row, price: price_paise / 100 }, dishes[i]);
    });
    if (pass === 1) await db.pool.query("update dishes set price_paise=1 where id='D0001'");
  }
  await assert.rejects(db.pool.query("update dishes set restaurant_id='R999' where id='D0001'"), { code: "23503" });
  await assert.rejects(db.pool.query("update dishes set price_paise=0 where id='D0001'"), { code: "23514" });
});

const profile = { diet: "jain", city: "Delhi", allergens: ["soy", "fish"], budget: 199.99 };
const web = { ...profile, address: "Test lane" };
const makeAccount = () => ({
  email: randomBytes(10).toString("hex") + "@example.invalid",
  password: randomBytes(18).toString("hex"), profile: web,
});
const issue = "/api/eval/token";
const me = "/api/profile";
const signup = "/api/auth/signup";
const login = "/api/auth/login";
const logout = "/api/auth/logout";
type HeadersMap = Record<string, string>;
function send(path: string, body?: unknown, headers: HeadersMap = {}) {
  return fetch(app.origin + path, {
    method: body === undefined ? "GET" : path === me ? "PUT" : "POST",
    headers: { "Content-Type": "application/json", Origin: app.origin, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
    redirect: "error", signal: AbortSignal.timeout(15000),
  });
}
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
async function evaluate() {
  const response = await send(issue, profile);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.ok(!response.headers.has("set-cookie"));
  const data = await response.json();
  assert.deepEqual(Object.keys(data), ["token"]);
  assert.ok(/^[a-f0-9]{64}$/.test(data.token));
  return data.token as string;
}
async function read(headers: HeadersMap) {
  const response = await send(me, undefined, headers);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  return response.json();
}
function session(response: Response) {
  assert.ok(response.ok, `HTTP ${response.status}`);
  const value = response.headers.get("set-cookie") ?? "";
  assert.ok(/HttpOnly/i.test(value) && /SameSite=Lax/i.test(value));
  return { Cookie: value.split(";")[0] };
}

test("production app: invalid requests create no accounts; missing and invalid bearer denied", async () => {
  app = await startApp();
  for (const patch of [{ diet: "egg" }, { city: "" }, { budget: undefined }, { budget: "50" },
    { allergens: null }, { user_id: "other" }, { admin: true }]) {
    assert.equal((await send(issue, { ...profile, ...patch })).status, 400);
  }
  assert.equal((await send(issue, "{")).status, 400);
  assert.equal((await send(issue, profile, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await send(issue, "x".repeat(9000))).status, 413);
  for (const h of [{}, bearer("invalid"), bearer("a".repeat(64)), { Authorization: "Basic invalid" }]) {
    assert.equal((await send(me, undefined, h)).status, 401);
  }
  assert.equal((await db.pool.query("select * from users")).rowCount, 0);
});

test("identical concurrent requests create distinct owners; expiry, revocation and rollback", async () => {
  const [a, b] = await Promise.all([evaluate(), evaluate()]);
  assert.ok(a !== b);
  const rows = (await db.pool.query(`select user_id, kind, email, password_hash, default_budget, lat, lng
    from access_tokens join users on id=user_id join profiles using(user_id) where digest=any($1)`,
  [[digest(a), digest(b)]])).rows;
  assert.equal(rows.length, 2);
  assert.ok(rows[0].user_id !== rows[1].user_id);
  assert.ok(rows.every(r => r.kind === "eval" && !r.email && !r.password_hash &&
    r.default_budget === 19999 && r.lat === 28.6139 && r.lng === 77.209));
  assert.equal((await db.pool.query("select * from access_tokens where digest=any($1)", [[a,b]])).rowCount, 0);
  assert.deepEqual(await read(bearer(a)), { ...profile, address: "Delhi city centre" });
  assert.equal((await send(`${me}?user_id=${rows[0].user_id}`, undefined, bearer(b))).status, 400);
  assert.equal((await send(me, web, bearer(a))).status, 401);
  await db.pool.query("update access_tokens set expires_at=now() where digest=$1", [digest(a)]);
  await db.pool.query("update access_tokens set revoked_at=now() where digest=$1", [digest(b)]);
  for (const token of [a,b]) {
    assert.equal((await send(me, undefined, bearer(token))).status, 401);
    assert.equal((await send("/api/commerce/cart", undefined, bearer(token))).status, 401);
    assert.equal((await send("/api/commerce/cart", { dish_id: "D0001" }, bearer(token))).status, 401);
  }
  await db.pool.query("alter table access_tokens add constraint simulate_failure check(false) not valid");
  try {
    assert.equal((await send(issue, profile)).status, 503);
    assert.equal((await db.pool.query("select * from users")).rowCount, 2);
    assert.equal((await db.pool.query("select * from profiles")).rowCount, 2);
  } finally {
    await db.pool.query("alter table access_tokens drop constraint simulate_failure");
  }
  assert.equal((await db.pool.query("select count(*)::int as n from access_tokens")).rows[0].n, 2);
});

test("web signup/login/logout, CSRF, profile isolation and credential separation", async () => {
  const account = makeAccount();
  const credentials = { email: account.email.toUpperCase(), password: account.password };
  const foreign = { Origin: "https://example.invalid" };
  assert.equal((await send(signup, account, foreign)).status, 403);
  assert.equal((await send(signup, { ...account, profile: profile })).status, 400);
  const a = session(await send(signup, account));
  const b = session(await send(signup, makeAccount()));
  assert.equal((await send(signup, { ...account, ...credentials })).status, 409);
  const { id, password_hash: stored } = (await db.pool.query(
    "select id, password_hash from users where email=$1 and kind='web'", [account.email])).rows[0];
  assert.ok(stored !== account.password && await matchesPassword(account.password, stored));
  const evalAuth = bearer(await evaluate());
  assert.equal((await send(me, undefined, { ...a, ...bearer("invalid") })).status, 401);
  assert.equal((await send(me, undefined, { Cookie: a.Cookie + "tamper" })).status, 401);
  assert.equal((await send(me, undefined, { Cookie: a.Cookie.replace("=", "=x") })).status, 401);
  assert.equal((await send(me, { ...web, user_id: id }, b)).status, 400);
  assert.equal((await send(me, web, { ...b, ...foreign })).status, 403);
  assert.equal((await send(me, web, { ...b, ...evalAuth })).status, 401);
  assert.equal((await send(`${me}?user_id=${id}`, undefined, b)).status, 400);
  const updated = { ...web, diet: "eggetarian", city: "Mumbai", budget: 300 };
  assert.equal((await send(me, updated, a)).status, 200);
  assert.deepEqual(await read(b), web);
  assert.deepEqual(await read(a), updated);
  assert.deepEqual(await read({ ...evalAuth, ...a }), { ...profile, address: "Delhi city centre" });
  assert.equal((await db.pool.query("select version from profiles where user_id=$1", [id])).rows[0].version, 2);
  assert.equal((await send(logout, {}, { ...a, ...foreign })).status, 403);
  assert.equal((await send(logout, {}, a)).status, 200);
  assert.equal((await send(me, undefined, a)).status, 401);
  assert.equal((await send(login, { ...credentials, password: makeAccount().password })).status, 401);
  assert.equal((await send(login, credentials, foreign)).status, 403);
  const fresh = session(await send(login, credentials));
  assert.ok(fresh.Cookie !== a.Cookie);
  assert.deepEqual(await read(fresh), updated);
});

test("supplied five-token loopback smoke and shared request cap", async () => {
  execFileSync(process.execPath, ["scripts/check-token.mjs", app.origin], { stdio: "inherit" });
  await db.pool.query("update request_limits set hits=10000, resets_at=now()+interval '1 minute'");
  assert.equal((await send(issue, profile)).status, 429);
  const account = makeAccount();
  assert.equal((await send(signup, account)).status, 429);
  assert.equal((await send(login, { email: account.email, password: account.password })).status, 429);
  await db.pool.query("update request_limits set resets_at=now()");
  assert.equal((await send(issue, profile)).status, 200);
});

test("malformed credentials, unknown login and anonymous profile updates are rejected", async () => {
  const { email, password } = makeAccount();
  const before = (await db.pool.query("select count(*) from users")).rows[0].count;
  assert.equal((await send(signup, { email, password: "x", profile: web })).status, 400);
  assert.equal((await send(login, { email: "invalid", password })).status, 400);
  assert.equal((await send(login, { email, password })).status, 401);
  assert.equal((await send(me, web)).status, 401);
  assert.equal((await db.pool.query("select count(*) from users")).rows[0].count, before);
});

test("simulated HTTPS origin: Secure cookie and CSRF; evaluator needs no Origin or login", async () => {
  const origin = "https://twiggy.example.invalid";
  const configured = await startApp(origin);
  try {
    const account = makeAccount();
    const post = (path: string, data: unknown, headers: HeadersMap = {}) => fetch(configured.origin + path, {
      method: "POST", headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(data), redirect: "error",
    });
    assert.equal((await post(signup, account)).status, 403);
    const response = await post(signup, account, { Origin: origin });
    const cookie = session(response);
    assert.ok(/;\s*Secure\b/i.test(response.headers.get("set-cookie") ?? ""));
    assert.equal((await post(logout, {}, cookie)).status, 403);
    const result = await post(issue, profile);
    assert.equal(result.status, 200);
    const { token } = await result.json();
    assert.equal((await fetch(configured.origin + me, {
      headers: { Cookie: `twiggy_session=${token}` },
    })).status, 401);
    const readAcrossServers = await read(bearer(token));
    assert.deepEqual(readAcrossServers, { ...profile, address: "Delhi city centre" });
  } finally { await configured.stop(); }
});

commerceTests(() => app.origin);
mcpTests(() => app.origin);
agentTests(() => app.origin);
