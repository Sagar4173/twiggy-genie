import { createHash } from "node:crypto";
import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assertRunSchema } from "../lib/db/test-run.ts";

// Only this reviewed migration is safe to relocate. Fail closed on new SQL,
// including any change that could introduce additional qualified writes.
const reviewed = "f5fa9fed30e770a427a53182438cbb4ac7e4beae35a8302527c80d6c68d46b9f";

export function scopedMigration(sql: string, schema: string) {
  assertRunSchema(schema);
  const digest = createHash("sha256").update(sql.replaceAll("\r\n", "\n").trimEnd()).digest("hex");
  if (digest !== reviewed) throw new Error("Review migration isolation before running live tests");
  return sql.replaceAll('"public".', `"${schema}".`);
}

export async function withTestMigration(
  schema: string,
  apply: (config: { migrationsFolder: string; migrationsSchema: string }) => Promise<void>,
) {
  const sql = scopedMigration(readFileSync("migrations/0000_foundation.sql", "utf8"), schema);
  const journal = readFileSync("migrations/meta/_journal.json", "utf8");
  const { entries } = JSON.parse(journal);
  if (!Array.isArray(entries) || entries.length !== 1 || entries[0].tag !== "0000_foundation") {
    throw new Error("Unreviewed migration journal");
  }
  const folder = mkdtempDisposableSync(join(tmpdir(), "twiggy-sql-"));
  try {
    mkdirSync(join(folder.path, "meta"));
    writeFileSync(join(folder.path, "meta", "_journal.json"), journal);
    writeFileSync(join(folder.path, "0000_foundation.sql"), sql);
    await apply({ migrationsFolder: folder.path, migrationsSchema: schema });
  } finally {
    folder.remove(); // This process's temporary SQL files only.
  }
}
