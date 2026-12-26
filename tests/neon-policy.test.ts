import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import type { ClientBase } from "pg";
import { runSchema } from "../lib/db/test-run.ts";
import { runtimeConfig, maintenanceConfig, testConfig } from "../lib/db/neon.ts";
import { appOrigin } from "../lib/auth/origin.ts";

// Synthetic inputs only. Nothing in this file opens a connection.
const host = "ep-synthetic-test-123.us-east-2.aws.neon.tech";
const secret = randomBytes(20).toString("hex");
const url = (name: string, user = "twiggy_test", endpoint = host) =>
  `postgresql://${user}:${secret}@${endpoint}/${name}?sslmode=require&channel_binding=require`;
const target = {
  TWIGGY_ENV: "test",
  TEST_DATABASE_URL: url("twiggy_testing"),
  TEST_DATABASE_CONFIRM: `${host}/twiggy_testing`,
  TEST_NEON_BRANCH_ID: "br-test-123",
  TEST_EXCLUDED_ENDPOINT_IDS: "ep-dev,ep-preview,ep-production",
};

test("test connection is explicitly pinned, direct, scoped and certificate verified", () => {
  const { config } = testConfig(target);
  assert.equal(config.host, host);
  assert.equal(config.user, "twiggy_test");
  assert.equal(config.database, "twiggy_testing");
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
  assert.ok(config.enableChannelBinding);
  assert.throws(() => runtimeConfig(target)); // no run capability
  const scoped = runtimeConfig({ ...target, TWIGGY_TEST_RUN: randomBytes(32).toString("hex") });
  assert.equal(scoped.database, config.database);
  assert.ok("onConnect" in scoped && typeof scoped.onConnect === "function");
  assert.throws(() => maintenanceConfig(target));
});

test("fail closed on missing settings, production, Vercel, or ambiguous credentials", () => {
  for (const patch of [
    { TEST_DATABASE_URL: "" }, { TEST_DATABASE_CONFIRM: "" }, { TWIGGY_ENV: undefined },
    { TWIGGY_ENV: "production" }, { VERCEL: "1" }, { VERCEL_ENV: "preview" },
    { DATABASE_URL: target.TEST_DATABASE_URL }, { DATABASE_DIRECT_URL: url("twiggy_production") },
    { TEST_DATABASE_CONFIRM: `${host}/twiggy_test_2` },
    { TEST_DATABASE_URL: url("twiggy_testing", "neondb_owner") },
    { TEST_NEON_BRANCH_ID: "" }, { TEST_EXCLUDED_ENDPOINT_IDS: "ep-dev,ep-dev,ep-preview" },
    { TEST_EXCLUDED_ENDPOINT_IDS: "" }, { PGOPTIONS: "-c search_path=public" }, { DB_WRITE_CONFIRM: "set" },
    { TWIGGY_TEST_RUN: randomBytes(32).toString("hex") },
    ...["twiggy_development", "twiggy_production", "twiggy_preview", "twiggy_test_run01", "neondb", "prod_test", "postgres"]
      .map(name => ({ TEST_DATABASE_URL: url(name), TEST_DATABASE_CONFIRM: `${host}/${name}` })),
  ]) assert.throws(() => testConfig({ ...target, ...patch }));
});

test("block local engines, poolers for migrations, hostname lookalikes and URL overrides", () => {
  for (const endpoint of ["localhost", "127.0.0.1", "[::1]", "ep-a.neon.tech.example.org",
    "example.com", host.replace(".", "-pooler."), `${host}:1234`,
    ...["ep-dev", "ep-preview", "ep-production"].map(id => host.replace("ep-synthetic-test-123", id))]) {
    assert.throws(() => testConfig({ ...target, TEST_DATABASE_URL: url("twiggy_testing", "twiggy_test", endpoint),
      TEST_DATABASE_CONFIRM: `${endpoint}/twiggy_testing` }));
  }
  for (const suffix of ["&host=localhost", "&options=x", "&database=twiggy_production",
    "&sslmode=disable", "&user=admin", "&sslcert=x", "#fragment"]) {
    assert.throws(() => testConfig({ ...target, TEST_DATABASE_URL: target.TEST_DATABASE_URL + suffix }));
  }
  for (const input of ["broken", "http://localhost", target.TEST_DATABASE_URL.replace("sslmode=require", "sslmode=disable")]) {
    assert.throws(() => testConfig({ ...target, TEST_DATABASE_URL: input }),
      (e: Error) => !e.message.includes(input) && !e.message.includes(secret));
  }
});

test("test runtime refuses invalid run capabilities or changed pins", () => {
  for (const value of ["", "public", "twiggy_run_other", "a".repeat(63), "0".repeat(64) + ",public"]) {
    assert.throws(() => runtimeConfig({ ...target, TWIGGY_TEST_RUN: value }));
  }
  assert.throws(() => testConfig({ ...target, TEST_DATABASE_CONFIRM: "ep-other.aws.neon.tech/twiggy_testing" }));
});

test("app pool reconnects to the harness scope and refuses a different branch", async () => {
  const capability = randomBytes(32).toString("hex");
  const scope = runSchema(capability);
  const config = runtimeConfig({ ...target, TWIGGY_TEST_RUN: capability });
  assert.ok("onConnect" in config);
  const identity = {
    db: "twiggy_testing", role: "twiggy_test", login: "twiggy_test", owner: true,
    privileged: false, occupied: false, endpoint: host.split(".")[0], branch: target.TEST_NEON_BRANCH_ID,
  };
  const queries: string[] = [];
  const client = {
    async query(sql: string) {
      queries.push(sql);
      return { rows: [sql.includes("current_schema()") ? { active: scope, owned: true } : identity] };
    },
  } as unknown as ClientBase;
  await config.onConnect(client);
  await config.onConnect(client);
  assert.equal(queries.filter(sql => sql === `SET search_path TO "${scope}"`).length, 2);
  identity.branch = "br-unexpected";
  await assert.rejects(config.onConnect(client));
  assert.ok(queries.every(sql => !sql.includes("CREATE SCHEMA")));
});

test("preview origin comes from scoped configuration or the generated Vercel domain only", () => {
  const preview = { VERCEL_ENV: "preview", VERCEL_URL: "twiggy-preview.vercel.app" };
  assert.equal(appOrigin(preview), "https://twiggy-preview.vercel.app");
  assert.equal(appOrigin({ ...preview, APP_URL: "https://preview.example.org" }), "https://preview.example.org");
  assert.equal(appOrigin({ ...preview, VERCEL_URL: "example.org" }), undefined);
  assert.equal(appOrigin({ ...preview, VERCEL_ENV: "production" }), undefined);
  assert.equal(appOrigin({ ...preview, APP_URL: "http://localhost:3000" }), undefined);
  assert.equal(appOrigin({ APP_URL: "http://localhost:3000" }), "http://localhost:3000");
});

test("production requires the restricted pooled identity and keeps owner access on the maintenance path", () => {
  const db = "twiggy_production";
  const pooled = (user: string) => url(db, user, host.replace(".", "-pooler."));
  const env = { TWIGGY_ENV: "production", DATABASE_URL: pooled("twiggy_runtime"),
    DATABASE_DIRECT_URL: url(db, "twiggy-genie_owner"), DB_WRITE_CONFIRM: `${host}/${db}` };
  assert.equal(runtimeConfig(env).user, "twiggy_runtime");
  assert.equal(maintenanceConfig(env).user, "twiggy-genie_owner");
  for (const user of ["twiggy-genie_owner", "twiggy%2Dgenie_owner", "app", "twiggy_test",
    "twiggy_accept_6db", "TWIGGY_RUNTIME", "twiggy_runtime_extra"]) {
    for (const VERCEL_ENV of [undefined, "production"]) {
      assert.throws(() => runtimeConfig({ ...env, VERCEL_ENV, DATABASE_URL: pooled(user) }),
        /Unsafe or incomplete Neon configuration/);
    }
  }
});

test("runtime and manual maintenance enforce environment and direct/pooled endpoint pairing", () => {
  for (const name of ["development", "preview", "production"]) {
    const db = `twiggy_${name}`;
    const direct = url(db, "owner");
    const env = { TWIGGY_ENV: name, DATABASE_URL: url(db, name === "production" ? "twiggy_runtime" : "app", host.replace(".", "-pooler.")),
      DATABASE_DIRECT_URL: direct, DB_WRITE_CONFIRM: `${host}/${db}` };
    assert.equal(runtimeConfig({ ...env, VERCEL_ENV: name }).database, db);
    assert.equal(maintenanceConfig(env).host, host);
    assert.throws(() => runtimeConfig({ ...env, DATABASE_URL: direct }));
    assert.throws(() => runtimeConfig({ ...env, DATABASE_URL: url(db, "app", "localhost") }));
    assert.throws(() => runtimeConfig({ ...env, VERCEL_ENV: "other" }));
    assert.throws(() => maintenanceConfig({ ...env, VERCEL: "1" }));
    assert.throws(() => maintenanceConfig({ ...env, DB_WRITE_CONFIRM: "" }));
    assert.throws(() => maintenanceConfig({ ...env, DATABASE_DIRECT_URL: env.DATABASE_URL }));
    assert.throws(() => maintenanceConfig({ ...env, DATABASE_URL: env.DATABASE_URL.replace("ep-synthetic", "ep-wrong") }));
  }
  assert.throws(() => runtimeConfig({ TWIGGY_ENV: "preview", DATABASE_URL:
    url("twiggy_production", "app", host.replace(".", "-pooler.")) }));
  assert.throws(() => runtimeConfig({}));
});
