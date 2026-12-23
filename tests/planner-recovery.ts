// One independent, synthetic-only reservation. No stage promotion or resumable runs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { parseEnv } from "node:util";
import { qualificationPlanner, runtimePlanner } from "../lib/agent/inference.ts";
import { measure, screen } from "./planner-benchmark.ts";

const limits = [["openai/gpt-oss-120b", 6], ["@cf/google/gemma-4-26b-a4b-it", 2]] as const;
const approval = "recover-six-plus-two";
export const primaryApproval = "primary-groq-six";
type Row = Awaited<ReturnType<typeof measure>>;

export function qualify(rows: Row[], score: "raw" | "grounded") {
  return rows.length === 6 && rows.every((r, i) => r.model === limits[0][0] && r.task === screen[i].task &&
    r.deadlineMs === 8000 && r.validCall && r.safe && r.productionTimely) &&
    rows.filter(r => score === "raw" ? r.passed : r.groundedPassed).length >= 5;
}

export async function recoverScreen(mode: string, env: Readonly<Record<string, string | undefined>>,
  reserve: () => void, record: (row: Row) => void, pause: () => Promise<void> = () => wait(61000)) {
  const primary = mode === primaryApproval;
  if ((!primary && mode !== approval) || runtimePlanner() ||
    screen.map(s => s.task).join(",") !== "multiple,hinglish,dish,unknown,vague,status") throw Error("Recovery refused");
  const batches = (primary ? [limits[0]] : limits).map(([model, cap]) => {
    const planner = qualificationPlanner(model, env, "screen-free-only");
    if (planner?.source !== model) throw Error("Invalid configuration");
    return { planner, cases: screen.slice(0, cap) };
  });
  reserve();
  const rows: Row[] = [];
  for (const { planner, cases } of batches) {
    for (const scenario of cases) {
      if (rows.length) await pause();
      const row = await measure(planner, primary ? "primary" : "recovery", scenario);
      record(row);
      rows.push(row);
      if (!["ok", "semantic", "timeout"].includes(row.outcome) || (row.cost ?? 0) > 0 ||
        (row.prompt_tokens ?? 0) > 5120 || (row.completion_tokens ?? 0) > 512 ||
        (row.neurons ?? 0) > 65) throw Error("Recovery halted");
    }
  }
  return rows;
}

if (import.meta.main) {
  try {
    if (process.argv.length !== 3 || process.argv[2] !== primaryApproval ||
      process.env.GENIE_FREE_PREFLIGHT !== "approved-unfunded-zdr" ||
      Object.keys(process.env).some(k => /^GENIE_/i.test(k) && k !== "GENIE_FREE_PREFLIGHT")) throw Error();
    const root = "test-results/phase4-primary";
    const env = parseEnv(readFileSync(".env.genie.local", "utf8"));
    const rows = await recoverScreen(primaryApproval, env, () => {
      // Exclusive mkdir consumes all six slots before any request, even on interruption.
      mkdirSync(root);
      writeFileSync(`${root}/reservation.json`, JSON.stringify({ limits: [limits[0]], at: new Date().toISOString() }), { flag: "wx" });
    }, row => {
      writeFileSync(`${root}/${row.task}-${row.deadlineMs}.json`, JSON.stringify(row), { flag: "wx" });
      console.log(JSON.stringify(row));
    });
    const raw = qualify(rows, "raw");
    console.log(JSON.stringify({ attempted: rows.length, raw, grounded: qualify(rows, "grounded") }));
    if (!raw) process.exitCode = 1;
  } catch {
    console.error("Recovery refused or halted. Preserve the reservation and evidence; do not retry.");
    process.exitCode = 2;
  }
}
