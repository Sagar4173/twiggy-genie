// Offline-testable helpers for the private loopback signed-in acceptance.
// Importing this module has no database, network, filesystem-write or loader side effects.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { once } from "node:events";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { NextRequest } from "next/server";
import { testConfig } from "../lib/db/neon.ts";
import {
  ENV_APPROVAL, ENV_COMMIT, ENV_DIGEST, FROZEN_BENCHMARK_DIGEST, FROZEN_BENCHMARK_FILES,
  HARNESS_FILES, PINNED_TEST_TARGET, PROVIDER, SIGNED_IN_APPROVAL,
} from "./signed-in-cases.ts";

export class HarnessRefusal extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export function sha256Files(root: string, files: readonly string[]) {
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update(readFileSync(join(root, file)));
  return hash.digest("hex");
}

export function harnessDigest(root = process.cwd()) {
  return sha256Files(root, HARNESS_FILES);
}

export function frozenBenchmarkDigest(root = process.cwd()) {
  return sha256Files(root, FROZEN_BENCHMARK_FILES);
}

export function verifyFrozenBenchmark(root = process.cwd()) {
  const actual = frozenBenchmarkDigest(root);
  if (actual !== FROZEN_BENCHMARK_DIGEST) throw new HarnessRefusal("frozen_source");
  return actual;
}

export function validateAuthorizationEnv(env: Readonly<Record<string, string | undefined>>) {
  if (env[ENV_APPROVAL] !== SIGNED_IN_APPROVAL) throw new HarnessRefusal("authorization");
  const commit = env[ENV_COMMIT] ?? "";
  const digest = env[ENV_DIGEST] ?? "";
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new HarnessRefusal("commit_shape");
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new HarnessRefusal("digest_shape");
  if (env.TWIGGY_TRADEOFF || env.TWIGGY_ACCEPTANCE) throw new HarnessRefusal("expired_authorization");
  return { commit, digest };
}

export function validateReview(input: {
  head: string; status: string; digest: string; expectedCommit: string; expectedDigest: string;
  isAncestor?: boolean; changedPaths?: readonly string[];
}) {
  if (!/^[a-f0-9]{40}$/.test(input.head) ||
      !/^[a-f0-9]{40}$/.test(input.expectedCommit)) {
    throw new HarnessRefusal("commit");
  }
  if (input.head !== input.expectedCommit) {
    const docsOnly = input.isAncestor === true && Array.isArray(input.changedPaths) &&
      input.changedPaths.length > 0 &&
      input.changedPaths.every(path => path.startsWith("docs/") || path === "AI_USAGE.md" ||
        path === "README.md");
    if (!docsOnly) throw new HarnessRefusal("commit");
  }
  if (input.status.trim() !== "") throw new HarnessRefusal("dirty_worktree");
  if (!/^[a-f0-9]{64}$/.test(input.digest) || input.digest !== input.expectedDigest) {
    throw new HarnessRefusal("digest");
  }
}

export function readGitReview(cwd: string, expectedCommit: string) {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
  const status = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"],
    { cwd, encoding: "utf8" });
  let isAncestor = head === expectedCommit;
  let changedPaths: string[] = [];
  if (head !== expectedCommit) {
    try {
      execFileSync("git", ["merge-base", "--is-ancestor", expectedCommit, head],
        { cwd, encoding: "utf8", stdio: "ignore" });
      isAncestor = true;
      changedPaths = execFileSync("git", ["diff", "--name-only", `${expectedCommit}..${head}`],
        { cwd, encoding: "utf8" }).trim().split(/\r?\n/).filter(Boolean);
    } catch { isAncestor = false; }
  }
  return { head, status, isAncestor, changedPaths };
}

export function validatePinnedTestEnv(env: Readonly<Record<string, string | undefined>>) {
  return validateTestTarget(env, PINNED_TEST_TARGET);
}

// testConfig restricts IDs to lowercase letters, digits and hyphens. Newlines
// therefore delimit IDs unambiguously; the three exclusions are an unordered set.
function fingerprint(ids: string[]) {
  return createHash("sha256").update(ids.join("\n")).digest("hex");
}

export function validateTestTarget(env: Readonly<Record<string, string | undefined>>,
  pins: { targetSha256: string; exclusionsSha256: string }) {
  let parsed: ReturnType<typeof testConfig>;
  try {
    parsed = testConfig(env);
  } catch {
    throw new HarnessRefusal("target");
  }
  const { config, identity } = parsed;
  if (fingerprint([identity.endpoint, identity.branch]) !== pins.targetSha256 ||
      config.database !== PINNED_TEST_TARGET.database ||
      config.user !== PINNED_TEST_TARGET.role ||
      config.ssl.rejectUnauthorized !== true || config.enableChannelBinding !== true) {
    throw new HarnessRefusal("target");
  }
  const excluded = (env.TEST_EXCLUDED_ENDPOINT_IDS ?? "").split(",");
  if (excluded.length !== 3 || new Set(excluded).size !== 3 ||
      fingerprint(excluded.sort()) !== pins.exclusionsSha256) {
    throw new HarnessRefusal("exclusions");
  }
  let url: URL | null;
  try { url = URL.parse(env.TEST_DATABASE_URL ?? ""); } catch { throw new HarnessRefusal("target"); }
  if (!url || url.searchParams.get("sslmode") !== "verify-full") throw new HarnessRefusal("tls");
  return parsed;
}

export function validateProviderEnv(env: Readonly<Record<string, string | undefined>>) {
  if (!env.GENIE_GROQ_KEY || !/^[!-~]+$/.test(env.GENIE_GROQ_KEY)) {
    throw new HarnessRefusal("provider_key");
  }
  if (env.GENIE_INFERENCE !== "off" || env.GENIE_BENCHMARK !== "off" ||
      (env.GENIE_MODEL ?? "") !== "") {
    throw new HarnessRefusal("provider_switch");
  }
  if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_URL || env.APP_URL) {
    throw new HarnessRefusal("hosting");
  }
  return env.GENIE_GROQ_KEY;
}

export function createReservation(directory: string, record: Record<string, unknown>) {
  mkdirSync(dirname(directory), { recursive: true });
  try {
    mkdirSync(directory);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "EEXIST") throw new HarnessRefusal("reservation");
    throw error;
  }
  writeFileSync(join(directory, "reservation.json"),
    JSON.stringify({ at: new Date().toISOString(), ...record }), { flag: "wx" });
}

const forbiddenKey = /(?:cookie|authorization|password|secret|bearer|email|address|nonce|confirmation|session|api[_-]?key|provider[_-]?key|^token$|^user_?id$|^order_?id$)/i;
const forbiddenStrings = [
  /twiggy_session\s*=/i,
  /\bBearer\s+[!-~]+/i,
  /\bgenie\.[a-f0-9]{64}\b/i,
  /postgres(?:ql)?:\/\//i,
  /api\.groq\.com/i,
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
  /\b(?:authorization|password|secret)\s*[:=]/i,
];

export function assertSafeEvidence(value: unknown, path = "evidence"): void {
  if (typeof value === "undefined") return;
  if (typeof value === "string") {
    if (forbiddenStrings.some(pattern => pattern.test(value))) {
      throw new HarnessRefusal("unsafe_evidence");
    }
    return;
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) assertSafeEvidence(value[i], `${path}[${i}]`);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      if (forbiddenKey.test(key)) throw new HarnessRefusal("unsafe_evidence");
      assertSafeEvidence(entry, `${path}.${key}`);
    }
    return;
  }
  throw new HarnessRefusal("unsafe_evidence");
}

export function writeEvidence(directory: string, file: string, value: Record<string, unknown>) {
  if (!/^[a-z0-9-]+\.json$/.test(file)) throw new HarnessRefusal("evidence_name");
  assertSafeEvidence(value);
  mkdirSync(directory, { recursive: true });
  const content = JSON.stringify({ at: new Date().toISOString(), ...value });
  try {
    writeFileSync(join(directory, file), content, { flag: "wx" });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "EEXIST") throw new HarnessRefusal("evidence_exists");
    throw error;
  }
}

const runtimeAdvisorMarker = `export function runtimeAdvisor(): ReturnType<typeof comparisonAdapter> | undefined {
  // No delegated grant, request field or environment flag can enable public inference.
  return undefined;
}`;
const runtimeTradeoffMarker = `export function runtimeTradeoff(): typeof tradeoffAdapter | undefined {
  // Activation requires a separate reviewed server change, never an env or HTTP switch.
  return undefined;
}`;
const runtimeTradeoffReplacement = `export function runtimeTradeoff(): typeof tradeoffAdapter | undefined {
  // Private signed-in acceptance may install a process-only wrapper; public runtime stays off.
  const hook = (globalThis as unknown as {
    __twiggySignedInProvider?: {
      active?: boolean;
      wrap?: (adapter: ReturnType<typeof tradeoffAdapter>) => ReturnType<typeof tradeoffAdapter>;
    };
  }).__twiggySignedInProvider;
  if (!hook?.active || typeof hook.wrap !== "function") return undefined;
  return (key: string, reserve: () => Promise<boolean>) => hook.wrap!(tradeoffAdapter(key, reserve));
}`;

export function buildPatchedInferenceSource(source: string) {
  const tradeoffCount = source.split(runtimeTradeoffMarker).length - 1;
  const advisorCount = source.split(runtimeAdvisorMarker).length - 1;
  if (tradeoffCount !== 1 || advisorCount !== 1) throw new HarnessRefusal("inference_source");
  const patched = source.replace(runtimeTradeoffMarker, runtimeTradeoffReplacement);
  if (!patched.includes(runtimeAdvisorMarker) || patched.split(runtimeTradeoffReplacement).length !== 2) {
    throw new HarnessRefusal("inference_source");
  }
  return patched;
}

type ProviderHook = {
  active?: boolean;
  wrap?: (adapter: unknown) => unknown;
};

export function setSignedInProviderHook(hook: ProviderHook | undefined) {
  const holder = globalThis as unknown as { __twiggySignedInProvider?: ProviderHook };
  if (hook) holder.__twiggySignedInProvider = hook;
  else delete holder.__twiggySignedInProvider;
}

let hooksInstalled = false;
export function installRuntimeHooks(root = process.cwd()) {
  if (hooksInstalled) throw new HarnessRefusal("hooks_already_installed");
  hooksInstalled = true;
  const rootUrl = pathToFileURL(root + "/").href;
  const inferenceUrl = pathToFileURL(resolve(root, "lib/agent/inference.ts")).href;
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "next/server") return nextResolve("next/server.js", context);
      if ((specifier.startsWith("./") || specifier.startsWith("../")) &&
          context.parentURL?.startsWith(rootUrl) && !context.parentURL.includes("/node_modules/")) {
        const base = dirname(fileURLToPath(context.parentURL));
        const candidate = resolve(base, specifier);
        for (const entry of [candidate, `${candidate}.ts`, `${candidate}.tsx`, `${candidate}.js`,
          resolve(candidate, "index.ts"), resolve(candidate, "index.tsx")]) {
          if (existsSync(entry) && statSync(entry).isFile()) {
            return nextResolve(pathToFileURL(entry).href, context);
          }
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === inferenceUrl) {
        const source = readFileSync(fileURLToPath(url), "utf8");
        return { format: "module-typescript", source: buildPatchedInferenceSource(source),
          shortCircuit: true };
      }
      return nextLoad(url, context);
    },
  });
}

export type RouteHandler = (request: NextRequest) => Promise<Response> | Response;
type Method = "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "HEAD" | "OPTIONS";
export type RouteMap = Record<string, Partial<Record<Method, RouteHandler>>>;

type NextServerModule = {
  NextRequest: new (input: string, init?: RequestInit) => NextRequest;
};

export async function startLoopback(routes: RouteMap) {
  const moduleUrl = pathToFileURL(resolve(process.cwd(), "node_modules/next/server.js")).href;
  const nextModule = await import(moduleUrl) as NextServerModule;
  const { NextRequest: RequestClass } = nextModule;
  let port = 0;
  const server: Server = createServer((request, response) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(500, { "Cache-Control": "no-store" });
      if (!response.writableEnded) response.end();
    });
  });
  async function handle(request: IncomingMessage, response: ServerResponse) {
    const rawUrl = request.url ?? "/";
    if (!rawUrl.startsWith("/") || rawUrl.startsWith("//")) {
      response.writeHead(400, { "Cache-Control": "no-store" });
      response.end();
      return;
    }
    const origin = `http://127.0.0.1:${port}`;
    const target = new URL(rawUrl, origin);
    const route = routes[target.pathname];
    const method = (request.method ?? "GET") as Method;
    const handler = route?.[method];
    if (!handler) {
      response.writeHead(404, { "Cache-Control": "no-store" });
      response.end();
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.length;
      if (size > 65_536) {
        response.writeHead(413, { "Cache-Control": "no-store" });
        response.end();
        return;
      }
      chunks.push(buffer);
    }
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
      else headers.set(key, value);
    }
    const body = Buffer.concat(chunks);
    const abort = new AbortController();
    response.on("close", () => { if (!response.writableEnded) abort.abort(); });
    const nextRequest = new RequestClass(target.href, {
      method, headers, body: method === "GET" || method === "HEAD" || !body.length ? undefined : body,
      signal: abort.signal,
    });
    const result = await handler(nextRequest);
    const output: Record<string, string | string[]> = {};
    result.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "set-cookie") output[key] = value;
    });
    const cookies = typeof result.headers.getSetCookie === "function" ? result.headers.getSetCookie() : [];
    if (cookies.length) output["set-cookie"] = cookies;
    response.writeHead(result.status, output);
    if (result.body) {
      const reader = result.body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!response.write(value)) await once(response, "drain");
        }
      } finally {
        reader.releaseLock();
      }
    }
    response.end();
  }
  await new Promise<void>((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", () => resolveListen());
  });
  const address = server.address();
  if (!address || typeof address === "string" || address.address !== "127.0.0.1") {
    server.close();
    throw new HarnessRefusal("loopback");
  }
  const boundPort = address.port;
  port = boundPort;
  const origin = `http://127.0.0.1:${boundPort}`;
  return {
    origin,
    async close() {
      server.closeAllConnections?.();
      await new Promise<void>(resolveClose => server.close(() => resolveClose()));
    },
  };
}

export function summarizeProviderCeilings() {
  return {
    model: PROVIDER.model,
    maxAttempts: PROVIDER.maxAttempts,
    spacingMs: PROVIDER.spacingMs,
    maxRequestBytes: PROVIDER.maxRequestBytes,
    maxCompletionTokens: PROVIDER.maxCompletionTokens,
    maxTotalTokens: PROVIDER.maxTotalTokens,
    plannedTotalTokens: PROVIDER.plannedTotalTokens,
    timeoutMs: PROVIDER.timeoutMs,
    overallMs: PROVIDER.overallMs,
  };
}
