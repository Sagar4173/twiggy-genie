// Standalone, synthetic-language acceptance only. Excluded from npm test.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { runtimeTradeoff, tradeoffAdapter } from "../lib/agent/inference.ts";
import { assessTradeoff, cases, scoreTradeoffs } from "./tradeoff-cases.ts";

const env = process.env;
const key = env.GENIE_GROQ_KEY;
const approval = env.TWIGGY_TRADEOFF;
delete env.TWIGGY_TRADEOFF;
if (!import.meta.main || approval !== "six-private-free-zdr" || runtimeTradeoff() || !key || !/^[!-~]+$/.test(key) ||
    env.GENIE_INFERENCE !== "off" || env.GENIE_BENCHMARK !== "off" || env.GENIE_MODEL !== "" ||
    Object.keys(env).some(k => /^(DATABASE_|TEST_DATABASE|VERCEL|TWIGGY_|NEXT_PUBLIC_|AUTH_SECRET)/i.test(k)) ||
    cases.length !== 6) throw Error("Private trade-off acceptance refused");

const hash = createHash("sha256");
for (const path of ["tests/tradeoff-live.ts", "tests/tradeoff-cases.ts", "tests/recommendation-cases.ts",
  "lib/agent/tradeoff.ts", "lib/agent/inference.ts"]) hash.update(path).update(readFileSync(path));
const digest = hash.digest("hex");
if (env.GENIE_TRADEOFF_DIGEST !== digest) throw Error("Source freeze mismatch");
for (let i = 0; i < cases.length; i++) await assessTradeoff(i);
const directory = "test-results/phase5e-tradeoff";
mkdirSync("test-results", { recursive: true });
mkdirSync(directory);
const record = (file: string, value: object) => writeFileSync(`${directory}/${file}.json`,
  JSON.stringify({ at: new Date().toISOString(), ...value }), { flag: "wx" });
record("reservation", { digest, maximum: 6, estimatedTokenCeiling: 33792 });
const results: Awaited<ReturnType<typeof assessTradeoff>>[] = [];
const deadline = AbortSignal.timeout(10 * 60_000);
let attempts = 0;
try {
  for (let i = 0; i < cases.length; i++) {
    if (i) await wait(61_000, undefined, { signal: deadline });
    const adapter = tradeoffAdapter(key, async () => {
      if (attempts !== i || attempts >= 6 || deadline.aborted) return false;
      record(`attempt-${++attempts}`, { index: i });
      return true;
    });
    const result = await assessTradeoff(i, async input => {
      const start = performance.now();
      const { decision, metrics } = await adapter.suggest(input, deadline);
      const ms = performance.now() - start;
      record(`response-${i + 1}`, { decision, metrics, ms });
      if (ms > 8000) throw Error("Late response");
      return decision;
    });
    results.push(result);
    record(`case-${i + 1}`, result);
  }
  const summary = scoreTradeoffs(results);
  record("complete", { attempts, ...summary });
  console.log(summary);
  if (!summary.pass) process.exitCode = 1;
} catch {
  record("stopped", { attempts, completed: results.length });
  throw Error("Stopped. Preserve the reservation; do not retry.");
}
