import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { runtimeConfig } from "./neon.ts";

function connect() {
  const pool = new pg.Pool({
    ...runtimeConfig(process.env), max: 4, idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000, query_timeout: 15000,
  });
  pool.on("error", () => console.error("Database connection lost"));
  return drizzle(pool);
}

const runtime = globalThis as typeof globalThis & { twiggyDb?: ReturnType<typeof connect> };
export function database() {
  return runtime.twiggyDb ??= connect();
}
