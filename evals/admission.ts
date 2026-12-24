import { isDeepStrictEqual } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Profile } from "../lib/agent/contracts.ts";
import type { Sample } from "./measure.ts";

export type Mode = "deterministic" | "comparison";

export function admission(env: Readonly<Record<string, string | undefined>>): Mode {
  const mode = env.TWIGGY_M6_MODE;
  if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_URL || env.PGOPTIONS ||
      env.TWIGGY_ENV !== "test" || env.DATABASE_URL || env.DATABASE_DIRECT_URL || env.DB_WRITE_CONFIRM ||
      env.TWIGGY_TEST_RUN || Object.keys(env).some(k => /^(GENIE_|(?:OPENAI|ANTHROPIC|GROQ|OPENROUTER|GEMINI|NVIDIA|CLOUDFLARE|ZAI)_)/i.test(k))) {
    throw Error("M6 preflight refused");
  }
  if (mode === "deterministic" && !("TWIGGY_M6_RUNTIME" in env) &&
      ((env.TWIGGY_M6 === "deterministic-40" && env.TWIGGY_M6_FREE === "neon-free-40") ||
       (env.TWIGGY_M6 === "deterministic-13" && env.TWIGGY_M6_FREE === "neon-free-13"))) return mode;
  if (mode === "comparison" && env.TWIGGY_M6 === "approved-40" && env.TWIGGY_M6_FREE === "unfunded-zdr-40" &&
      env.TWIGGY_M6_RUNTIME === "comparison-verified") return mode;
  throw Error("M6 preflight refused");
}

const regression = new Set([1, 2, 3, 4, 5, 6, 8, 10, 13, 15, 20, 29, 34]);
export function assigned(env: Readonly<Record<string, string | undefined>>, samples: Sample[]) {
  admission(env);
  if (samples.length !== 40 || samples.some((s, i) => s.id !== i + 1)) throw Error("Incomplete source");
  return env.TWIGGY_M6 === "deterministic-13" ? samples.filter(s => regression.has(s.id)) : samples;
}

export function httpCounts() {
  return { "POST /api/eval/token": 0, "GET /api/profile": 0, "POST /mcp": 0, total: 0 };
}

// Install only in the single-use deterministic CLI. The SDK uses global fetch.
export function localFetch(origin: string, dispatch: typeof fetch, counts = httpCounts()): typeof fetch {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) || new URL(origin).origin !== origin) throw Error("Expected loopback");
  return async (target, init) => {
    const request = target instanceof Request ? target : undefined;
    const url = request?.url ?? String(target);
    const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
    const headers = new Headers(init?.headers ?? request?.headers);
    const bearer = /^Bearer [a-f0-9]{64}$/.test(headers.get("authorization") ?? "");
    const route = url === origin + "/api/eval/token" && method === "POST" && !headers.has("authorization") ? "POST /api/eval/token" :
      url === origin + "/api/profile" && method === "GET" && bearer ? "GET /api/profile" :
      url === origin + "/mcp" && method === "POST" && bearer ? "POST /mcp" : undefined;
    if (headers.has("cookie") || !route) throw Error("Evaluation transport refused");
    // Count actual fetch dispatches including failed requests and SDK setup.
    counts[route]++;
    counts.total++;
    return dispatch(target, { ...init, redirect: "error" });
  };
}

export async function issue(origin: string, profile: Profile, send = fetch) {
  const result = await send(`${origin}/api/eval/token`, { method: "POST", redirect: "error",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile), signal: AbortSignal.timeout(15000) });
  if (!result.ok) throw Error("Token issuance failed");
  const { token } = await result.json();
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) throw Error("Invalid credential");
  const response = await send(`${origin}/api/profile`, { redirect: "error",
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
  const address = `${profile.city} city centre`;
  if (!response.ok || !isDeepStrictEqual(await response.json(), { ...profile, address })) {
    throw Error("Profile verification failed");
  }
  return { token, address };
}

type Metadata = { mode: Mode; commit: string; digest: string; buildDigest: string };
export function reserve(root: string, metadata: Metadata, samples: Sample[], model?: string) {
  if (!/^[a-f0-9]{40}$/.test(metadata.commit) || (metadata.mode === "comparison") !== !!model) {
    throw Error("Invalid reservation");
  }
  const dir = join(root, `m6-${metadata.commit}`);
  mkdirSync(root, { recursive: true });
  mkdirSync(dir); // One reservation per commit, including interruptions and both modes.
  function write(file: string, data: object) {
    if (!/^[a-z0-9-]+$/.test(file)) throw Error("Invalid evidence path");
    writeFileSync(join(dir, `${file}.json`), JSON.stringify({ ...data, ...metadata, runtimeQualified: false }), { flag: "wx" });
  }
  write("reservation", { at: new Date().toISOString(), model: model ?? null, ceiling: model ? 30 : 0,
    assigned: samples.map(s => ({ id: s.id, assertions: Object.keys(s.expect) })) });
  return write;
}
