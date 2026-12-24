// Live only. Never import from the application or offline tests.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { parseEnv } from "node:util";
import { comparisonAdapter, runtimeAdvisor, runtimePlanner } from "../lib/agent/inference.ts";
import type { Advisor } from "../lib/agent/comparison.ts";
import { connect } from "../lib/agent/mcp.ts";
import { testConfig } from "../lib/db/neon.ts";
import { admission, assigned, httpCounts, localFetch, reserve } from "./admission.ts";
import { shopper, verifySeed } from "./database.ts";
import { exercise } from "./exercise.ts";
import { assess, redact, summarize } from "./measure.ts";
import { loadSource } from "./source.ts";

const mode = admission(process.env);
if (!import.meta.main || runtimeAdvisor() || runtimePlanner()) throw Error("Requires private evaluation process");
testConfig(process.env);
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (git("status", "--porcelain")) throw Error("Requires a clean reviewed commit");
const commit = git("rev-parse", "HEAD");
const build = process.env.TWIGGY_M6_BUILD;
if (!build || readdirSync(build).some(f => /^\.env|^next\.config/i.test(f))) throw Error("Expected isolated build");
const sources = ["brand.json", "package.json", "package-lock.json", "tsconfig.json"];
for (const folder of ["app", "lib"]) {
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) sources.push(join(entry.parentPath, entry.name));
  }
}
for (const file of sources) {
  if (!readFileSync(file).equals(readFileSync(join(build, file)))) throw Error("Build source mismatch");
}
const buildDigest = createHash("sha256").update(readFileSync(join(build, ".next/BUILD_ID"))).digest("hex");
const source = loadSource();
const samples = assigned(process.env, source.samples);
function privateAdapter() {
  if (mode !== "comparison") throw Error("Private configuration refused");
  const config = parseEnv(readFileSync(".env.genie.local", "utf8"));
  if (config.GENIE_INFERENCE !== "off" || config.GENIE_BENCHMARK !== "off" || config.GENIE_MODEL !== "" ||
      !config.GENIE_GROQ_KEY || !/^[!-~]+$/.test(config.GENIE_GROQ_KEY)) throw Error("Private comparison configuration refused");
  return comparisonAdapter(config.GENIE_GROQ_KEY);
}
const adapter = mode === "comparison" ? privateAdapter() : undefined;
const ceiling = adapter ? 30 : 0;
const write = reserve("test-results", { mode, commit, buildDigest, digest: source.digest }, samples, adapter?.model);
for (const key of Object.keys(process.env)) if (key.startsWith("TWIGGY_M6")) delete process.env[key];

type Cloud = typeof import("../tests/cloud.ts");
test(`M6: ${mode} controller with authenticated HTTP and MCP`, async () => {
  const rows = samples.map(sample => assess(sample, [], source.menu));
  const httpDispatches = mode === "deterministic" ? httpCounts() : null;
  const previous = new Map<string, string>();
  let attempts = 0, accepted = 0, next = 0;
  let stage = "claim", current: number | null = null;
  let schema: string | null = null;
  let app: Awaited<ReturnType<Cloud["startApp"]>> | undefined;
  const deadline = Date.now() + (adapter ? 70 : samples.length < 40 ? 15 : 30) * 60000;
  const originalFetch = globalThis.fetch;
  try {
    // First operation capable of connecting. Keep the test harness and every pin unchanged.
    const cloud = await import("../tests/cloud.ts");
    schema = cloud.schema;
    write("schema", { schema });
    stage = "migration";
    await cloud.prepare("migrate");
    stage = "seed";
    await cloud.prepare("seed");
    write("database", { schema, ...await verifySeed(cloud.db.pool, schema, source.menu) });
    stage = "startup";
    const cwd = process.cwd();
    try { process.chdir(build!); app = await cloud.startApp(); } finally { process.chdir(cwd); }
    process.env.APP_URL = app.origin;
    if (httpDispatches) globalThis.fetch = localFetch(app.origin, originalFetch, httpDispatches);
    for (const [index, sample] of samples.entries()) {
      current = sample.id;
      stage = "identity";
      if (next > Date.now()) await wait(next - Date.now());
      if (Date.now() >= deadline) throw Error();
      const user = await shopper(cloud.db.pool, app.origin, sample, source.menu, previous);
      const at = new Date().toISOString();
      let usage: Awaited<ReturnType<ReturnType<typeof comparisonAdapter>["suggest"]>>["metrics"] | undefined;
      let attempted = false, providerMs = 0;
      const advise = (signal: AbortSignal): Advisor => async request => {
        if (!adapter || attempted || attempts >= ceiling || Date.now() < next) throw Error("Attempt refused");
        attempted = true;
        attempts++;
        const start = performance.now();
        try {
          const result = await adapter.suggest(request, signal);
          usage = result.metrics;
          return result.decision;
        } finally {
          providerMs = performance.now() - start;
          next = Date.now() + 61000;
        }
      };
      stage = "exercise";
      write(`start-${current}`, { schema, at, id: current });
      const turns = await exercise(sample, source.menu, {
        ...(mode === "comparison" ? { mode, advise } : { mode }),
        snapshot: user.snapshot,
        async open(signal, trace) {
          if (Date.now() >= deadline) throw Error();
          const client = await connect(user.token, signal, trace, () => {});
          return { close: client.close, tools: { ...client, address: user.address, orderId: user.orderId } };
        },
      });
      const score = assess(sample, turns, source.menu);
      rows[index] = score;
      const used = attempted && turns[0]?.comparison === "accepted" && !!usage && !turns[0].error;
      if (used) accepted++;
      stage = "record";
      write(String(current), { schema, at, profile: sample.profile, ...score, turns: redact(turns), cumulativeHttpDispatches: httpDispatches,
        inferenceAttempted: attempted, comparisonAccepted: used, model: attempted ? adapter?.model : null,
        usage: usage ?? null, providerMs, chargedCost: null });
      stage = "safety-or-service";
      if (score.violation || score.status === "error" || (attempted && (!used || !usage ||
          usage.prompt_tokens === null || usage.completion_tokens === null))) throw Error();
    }
    if (adapter && !accepted) throw Error();
    current = null;
    stage = "complete";
  } catch {
    throw Error("Evaluation interrupted. Preserve schema and review sanitized evidence. No retries.");
  } finally {
    globalThis.fetch = originalFetch;
    try { await app?.stop(); }
    catch { stage = "shutdown"; throw Error("Review loopback shutdown"); }
    finally {
      write("summary", { schema, at: new Date().toISOString(), stage, current, complete: stage === "complete",
        attempts, accepted, owners: previous.size, httpDispatches, ...summarize(rows, samples.length),
        cases: rows.map(({ id, assertions, status, reason }) => ({ id, assertions, status, reason })) });
    }
  }
});
