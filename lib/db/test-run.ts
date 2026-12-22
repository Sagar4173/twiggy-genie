import { createHash } from "node:crypto";

type Target = { endpoint: string; branch: string };
type Connection = { query(sql: string): Promise<{ rows: Record<string, unknown>[] }> };

// A logged schema name is insufficient to opt an app process into an old run.
export function runSchema(capability: string) {
  if (!/^[a-f0-9]{64}$/.test(capability)) throw new Error("Missing or invalid test run");
  return `twiggy_run_${createHash("sha256").update(capability).digest("hex").slice(0, 32)}`;
}

export function assertRunSchema(schema: string) {
  if (!/^twiggy_run_[a-f0-9]{32}$/.test(schema)) throw new Error("Invalid test schema");
}

async function verify(client: Connection, target: Target, schema: string) {
  assertRunSchema(schema);
  await client.query("SET search_path TO pg_catalog");
  const { rows: [row] } = await client.query(`
    SELECT current_database() AS db, current_user AS role, session_user AS login,
      current_setting('neon.endpoint_id', true) AS endpoint,
      current_setting('neon.branch_id', true) AS branch,
      (d.datdba = r.oid) AS owner,
      (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls
       OR pg_has_role(current_user, 'neon_superuser', 'MEMBER')
       OR EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid)) AS privileged,
      (EXISTS (SELECT FROM pg_namespace WHERE nspname IN ('drizzle', 'twiggy_test_claim'))
       OR EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace
                  AND relkind IN ('r','p','m','f','S'))
       OR EXISTS (SELECT FROM pg_type WHERE typnamespace = 'public'::regnamespace
                  AND typtype IN ('e','d'))) AS occupied
    FROM pg_roles r JOIN pg_database d ON d.datname = current_database()
    WHERE r.rolname = current_user`);
  if (!row || row.db !== "twiggy_testing" || row.role !== "twiggy_test" || row.login !== "twiggy_test" ||
    row.endpoint !== target.endpoint || row.branch !== target.branch ||
    row.owner !== true || row.privileged !== false || row.occupied !== false) {
    throw new Error("Unexpected Neon test identity or database state");
  }
}

export async function claimRun(client: Connection, target: Target, schema: string) {
  await verify(client, target, schema);
  // Atomic exclusive claim. Never adopt a preexisting schema, even after a crash.
  await client.query(`CREATE SCHEMA "${schema}"`);
}

export async function enterRun(client: Connection, target: Target, schema: string) {
  await verify(client, target, schema);
  await client.query(`SET search_path TO "${schema}"`);
  const { rows: [row] } = await client.query(`
    SELECT current_schema() AS active, nspowner = current_user::regrole AS owned
    FROM pg_catalog.pg_namespace WHERE nspname = current_schema()`);
  if (row?.active !== schema || row.owned !== true) throw new Error("Unverified test schema");
}
