import type { ClientBase } from "pg";
import { enterRun, runSchema } from "./test-run.ts";

type Environment = Readonly<Record<string, string | undefined>>;

function refuse(): never {
  // Never include URLs or parser errors in diagnostics.
  throw new Error("Unsafe or incomplete Neon configuration. Check the target and confirmation in README.md.");
}

function parse(value: string | undefined, pooled: boolean) {
  if (!value || /[\s\\#]/.test(value)) refuse();
  const url = URL.parse(value);
  if (!url || !["postgresql:", "postgres:"].includes(url.protocol) ||
    !/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(aws|azure)\.neon\.tech$/.test(url.hostname) ||
    url.hostname.split(".")[0].endsWith("-pooler") !== pooled ||
    (url.port && url.port !== "5432") || !url.username || !url.password) refuse();
  const params = url.searchParams;
  if (!["require", "verify-full"].includes(params.get("sslmode") ?? "")) refuse();
  for (const [key, setting] of params) {
    if (params.getAll(key).length !== 1 ||
      !(key === "sslmode" || (key === "channel_binding" && setting === "require"))) refuse();
  }
  let user, password;
  try {
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
  } catch { refuse(); }
  if (!/^[a-zA-Z0-9_-]+$/.test(user) || password.includes("\0")) refuse();
  // Reconstruct pg options; never forward untrusted connection-string overrides.
  return {
    host: url.hostname, port: 5432, user, password, database: url.pathname.slice(1),
    ssl: { rejectUnauthorized: true }, enableChannelBinding: true,
  };
}

function onVercel(env: Environment) {
  return Boolean(env.VERCEL || env.VERCEL_ENV || env.VERCEL_URL);
}

function testTarget(env: Environment) {
  if (onVercel(env) || env.TWIGGY_ENV !== "test" || env.DATABASE_URL || env.DATABASE_DIRECT_URL ||
    env.DB_WRITE_CONFIRM || env.PGOPTIONS) refuse();
  const config = parse(env.TEST_DATABASE_URL, false);
  const endpoint = config.host.split(".")[0];
  const branch = env.TEST_NEON_BRANCH_ID;
  const excluded = env.TEST_EXCLUDED_ENDPOINT_IDS?.split(",") ?? [];
  if (config.user !== "twiggy_test" || config.database !== "twiggy_testing" ||
    !branch || !/^br-[a-z0-9-]+$/.test(branch) ||
    excluded.length !== 3 || new Set(excluded).size !== 3 || excluded.includes(endpoint) ||
    excluded.some(id => !/^ep-[a-z0-9-]+$/.test(id) || id.endsWith("-pooler")) ||
    env.TEST_DATABASE_CONFIRM !== `${config.host}/${config.database}`) refuse();
  return { config, identity: { endpoint, branch } };
}

export function testConfig(env: Environment) {
  if (env.TWIGGY_TEST_RUN) refuse();
  return testTarget(env);
}

export function runtimeConfig(env: Environment) {
  if (env.TWIGGY_ENV === "test") {
    const { config, identity } = testTarget(env);
    const schema = runSchema(env.TWIGGY_TEST_RUN ?? "");
    return { ...config, onConnect: (client: ClientBase) => enterRun(client, identity, schema) };
  }
  if (env.TWIGGY_TEST_RUN || env.TEST_DATABASE_URL) refuse();
  const stage = env.TWIGGY_ENV;
  if (!stage || !["development", "preview", "production"].includes(stage) ||
    (onVercel(env) && env.VERCEL_ENV !== stage)) refuse();
  const config = parse(env.DATABASE_URL, true);
  if (config.database !== `twiggy_${stage}` || config.user === "twiggy_test") refuse();
  if (stage === "production" && config.user !== "twiggy_runtime") refuse();
  return config;
}

export function maintenanceConfig(env: Environment) {
  if (onVercel(env) || env.TWIGGY_ENV === "test") refuse();
  const runtime = runtimeConfig(env);
  const direct = parse(env.DATABASE_DIRECT_URL, false);
  if (direct.database !== runtime.database || direct.host !== runtime.host.replace("-pooler.", ".") ||
    direct.user === "twiggy_test" || env.DB_WRITE_CONFIRM !== `${direct.host}/${direct.database}`) refuse();
  return direct;
}
