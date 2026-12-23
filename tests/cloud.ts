import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { after } from "node:test";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { runtimeConfig, testConfig } from "../lib/db/neon.ts";
import { claimRun, runSchema } from "../lib/db/test-run.ts";
import { run } from "../scripts/database.ts";
import { withTestMigration } from "./migration.ts";

async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject).listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  server.close();
  if (!address || typeof address === "string") throw new Error("Expected TCP");
  return address.port;
}

// Capture the checked target once. Neither migration nor app accepts a caller-supplied URL.
const { config, identity } = testConfig(process.env);
const testEnv = {
  TWIGGY_ENV: "test", TEST_DATABASE_URL: process.env.TEST_DATABASE_URL!,
  TEST_DATABASE_CONFIRM: process.env.TEST_DATABASE_CONFIRM!,
  TEST_NEON_BRANCH_ID: process.env.TEST_NEON_BRANCH_ID!,
  TEST_EXCLUDED_ENDPOINT_IDS: process.env.TEST_EXCLUDED_ENDPOINT_IDS!,
  TWIGGY_TEST_RUN: randomBytes(32).toString("hex"),
  DATABASE_URL: "", DATABASE_DIRECT_URL: "", DB_WRITE_CONFIRM: "",
};
export const schema = runSchema(testEnv.TWIGGY_TEST_RUN);
const scoped = runtimeConfig(testEnv);
const bootstrap = new pg.Client({ ...config, connectionTimeoutMillis: 15000 });

try {
  await bootstrap.connect();
  await claimRun(bootstrap, identity, schema);
  console.log("Claimed single-use test schema:", schema);
} catch {
  throw new Error("Neon test preflight failed. Check endpoint, branch, test owner and public schema.");
} finally {
  await bootstrap.end();
}

const pool = new pg.Pool({ ...scoped, max: 1, connectionTimeoutMillis: 15000 });
after(() => pool.end());
export const db = { pool };
export async function prepare(command: "seed" | "migrate") {
  try {
    if (command === "migrate") {
      await withTestMigration(schema, options => migrate(drizzle(pool), options));
    } else {
      await run(pool, "seed");
    }
  } catch { throw new Error(`Test ${command} failed. Check migration review, Neon and the private ZIP.`); }
}

export async function startApp(publicOrigin?: string) {
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [
    "node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1",
  ], {
    env: {
      ...process.env, ...testEnv,
      GENIE_INFERENCE: "off", GENIE_OPENROUTER_KEY: "", GENIE_MODEL: "",
      APP_URL: publicOrigin ?? origin, AUTH_SECRET: randomBytes(32).toString("hex"),
      NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "pipe", "ignore"],
  });
  const exited = once(child, "exit");
  function stop() { child.kill(); return exited; }
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("App readiness timed out")), 30000);
      child.stdout.on("data", chunk => {
        if (/ready in|ready on/i.test(String(chunk))) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.once("exit", () => {
        clearTimeout(timer);
        reject(new Error("Server exited. Run npm run build first."));
      });
    });
    return { origin, stop, exited };
  } catch (error) {
    await stop();
    throw error;
  }
}
