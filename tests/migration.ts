import { createHash } from "node:crypto";
import { mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assertRunSchema } from "../lib/db/test-run.ts";

// Pin both the ordered journal and the exact reviewed SQL for each entry.
const reviewed = {
  "0000_foundation": "f5fa9fed30e770a427a53182438cbb4ac7e4beae35a8302527c80d6c68d46b9f",
  "0001_commerce": "a860188d67acf26f1bcff6cd952a381e02bad9bedea92c041e97689f7357c42f",
  "0002_genie": "2035d974a027c40017bbaee422002f8673d0310f2593875a873fc414848903b5",
};
const digest = (value: string) => createHash("sha256").update(value.replaceAll("\r\n", "\n").trimEnd()).digest("hex");

export function scopedMigration(sql: string, schema: string, tag: keyof typeof reviewed = "0000_foundation") {
  assertRunSchema(schema);
  if (digest(sql) !== reviewed[tag]) throw new Error("Review migration isolation before running live tests");
  return sql.replaceAll('"public".', `"${schema}".`);
}

export async function withTestMigration(
  schema: string,
  apply: (config: { migrationsFolder: string; migrationsSchema: string }) => Promise<void>,
) {
  const journal = readFileSync("migrations/meta/_journal.json", "utf8");
  if (digest(journal) !== "aae72047a8f57937d80af876b47995008367e644610cc086a458613dcacdf892") {
    throw new Error("Unreviewed migration journal");
  }
  const folder = mkdtempDisposableSync(join(tmpdir(), "twiggy-sql-"));
  try {
    mkdirSync(join(folder.path, "meta"));
    writeFileSync(join(folder.path, "meta", "_journal.json"), journal);
    for (const tag of Object.keys(reviewed) as (keyof typeof reviewed)[]) {
      const sql = scopedMigration(readFileSync(`migrations/${tag}.sql`, "utf8"), schema, tag);
      writeFileSync(join(folder.path, `${tag}.sql`), sql);
    }
    await apply({ migrationsFolder: folder.path, migrationsSchema: schema });
  } finally {
    folder.remove(); // This process's temporary SQL files only.
  }
}
