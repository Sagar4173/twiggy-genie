import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { claimRun, enterRun, runSchema } from "../lib/db/test-run.ts";
import { scopedMigration, withTestMigration } from "./migration.ts";

const target = { endpoint: "ep-test", branch: "br-test" };
const valid = { ...target, db: "twiggy_testing", role: "twiggy_test", login: "twiggy_test",
  owner: true, privileged: false, occupied: false };
const schema = runSchema(randomBytes(32).toString("hex"));

// Scripted driver responses exercise call order and refusal paths without a server.
function fixture(row: Record<string, unknown>, scope = { active: schema, owned: true }) {
  const calls: string[] = [];
  return {
    calls, async query(sql: string) {
      calls.push(sql);
      return { rows: [sql.includes("current_schema()") ? scope : row] };
    },
  };
}

test("identity, branch, role, privileges and clean public state checked before any DDL", async () => {
  for (const patch of [{ db: "twiggy_production" }, { db: "twiggy_preview" }, { db: "twiggy_development" },
    { login: "other" }, { role: "other" }, { privileged: true }, { endpoint: "ep-other" },
    { branch: "br-other" }, { endpoint: null }, { branch: undefined }, { owner: false },
    { occupied: true }, { occupied: undefined }, { privileged: undefined }]) {
    const client = fixture({ ...valid, ...patch });
    await assert.rejects(claimRun(client, target, schema));
    assert.ok(client.calls.every(sql => !sql.includes("CREATE SCHEMA")));
    await assert.rejects(enterRun(client, target, schema));
  }
});

test("independent runs claim distinct schemas and fail on collisions without reset", async () => {
  const names = Array.from({ length: 32 }, () => runSchema(randomBytes(32).toString("hex")));
  assert.equal(new Set(names).size, names.length);
  const client = fixture(valid);
  await Promise.all(names.map(name => claimRun(client, target, name)));
  assert.deepEqual(client.calls.filter(sql => sql.startsWith("CREATE")).sort(),
    names.map(name => `CREATE SCHEMA "${name}"`).sort());
  const collision = { async query(sql: string) {
    if (sql.startsWith("CREATE")) throw new Error("duplicate");
    return { rows: [valid] };
  } };
  await assert.rejects(claimRun(collision, target, schema), /duplicate/);
  assert.ok(!client.calls.some(sql => /DROP|TRUNCATE|DELETE|IF NOT EXISTS/i.test(sql)));
});

test("every connection verifies its schema, has no public fallback and rejects injected names", async () => {
  const client = fixture(valid);
  await enterRun(client, target, schema);
  assert.ok(client.calls.includes(`SET search_path TO "${schema}"`));
  await assert.rejects(enterRun(fixture(valid, { active: "public", owned: true }), target, schema));
  await assert.rejects(enterRun(fixture(valid, { active: schema, owned: false }), target, schema));
  for (const bad of ["public", "drizzle", schema + '",public', "twiggy_run_", schema.toUpperCase()]) {
    const unsafe = fixture(valid);
    await assert.rejects(claimRun(unsafe, target, bad));
    await assert.rejects(enterRun(unsafe, target, bad));
    assert.equal(unsafe.calls.length, 0);
  }
});

test("test migration scopes all five references and journal; rejects unreviewed SQL", async () => {
  const original = readFileSync("migrations/0000_foundation.sql", "utf8");
  const scoped = scopedMigration(original, schema);
  assert.equal(scoped.split(`"${schema}".`).length - 1, 5);
  assert.equal(scoped.replaceAll(`"${schema}".`, '"public".'), original);
  assert.throws(() => scopedMigration(original + "\nDROP TABLE public.users;", schema));
  assert.throws(() => scopedMigration(original, "public"));
  await withTestMigration(schema, async config => {
    assert.equal(config.migrationsSchema, schema);
    assert.equal(readFileSync(`${config.migrationsFolder}/0000_foundation.sql`, "utf8"), scoped);
    assert.deepEqual(JSON.parse(readFileSync(`${config.migrationsFolder}/meta/_journal.json`, "utf8")),
      JSON.parse(readFileSync("migrations/meta/_journal.json", "utf8")));
  });
  assert.equal(readFileSync("migrations/0000_foundation.sql", "utf8"), original);
});

test("simultaneous migration copies have separate journals and clean up local files on failure", async () => {
  const folders = new Set<string>();
  const other = runSchema(randomBytes(32).toString("hex"));
  const results = await Promise.allSettled([schema, other].map(name =>
    withTestMigration(name, async ({ migrationsFolder, migrationsSchema }) => {
      folders.add(migrationsFolder);
      assert.equal(migrationsSchema, name);
      const sql = readFileSync(`${migrationsFolder}/0000_foundation.sql`, "utf8");
      assert.ok(sql.includes(`"${name}".`) && !sql.includes('"public".'));
      if (name === other) throw new Error("simulated migration failure");
    })));
  assert.equal(folders.size, 2);
  assert.equal(results[0].status, "fulfilled");
  assert.ok(results[1].status === "rejected" && results[1].reason.message === "simulated migration failure");
  for (const folder of folders) assert.equal(existsSync(folder), false);
});

test("commerce migration is additive, reviewed separately, scoped and ordered after foundation", async () => {
  const journal = JSON.parse(readFileSync("migrations/meta/_journal.json", "utf8"));
  assert.deepEqual(journal.entries.map((entry: { tag: string }) => entry.tag), ["0000_foundation", "0001_commerce", "0002_genie"]);
  const sql = readFileSync("migrations/0001_commerce.sql", "utf8");
  assert.doesNotMatch(sql, /\b(drop|truncate|delete from|update\s+"|set search_path)\b/i);
  assert.throws(() => scopedMigration(sql + "\nCREATE TABLE public.wrong();", schema, "0001_commerce"));
  assert.throws(() => scopedMigration(sql, schema));
  await withTestMigration(schema, async config => {
    const copy = readFileSync(`${config.migrationsFolder}/0001_commerce.sql`, "utf8");
    assert.equal(copy.split(`"${schema}".`).length - 1, 8);
    assert.equal(copy.replaceAll(`"${schema}".`, '"public".'), sql);
    assert.doesNotMatch(copy, /"public"\./);
  });
});

test("conversation migration has one local owner FK and no other target", async () => {
  await withTestMigration(schema, async config => {
    const copy = readFileSync(`${config.migrationsFolder}/0002_genie.sql`, "utf8");
    assert.ok(copy.includes(`REFERENCES "${schema}"."profiles"`));
    assert.doesNotMatch(copy, /"public"|\b(drop|truncate|delete from|update\s+"|set search_path)\b/i);
  });
});
