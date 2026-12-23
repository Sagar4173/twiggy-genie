// Live-only. Never import this file from an offline suite or application route.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { parseEnv } from "node:util";
import { comparisonAdapter, runtimeAdvisor } from "../lib/agent/inference.ts";
import { connect } from "../lib/agent/mcp.ts";
import { admission } from "./admission.ts";
import { loadSource } from "./source.ts";
import { exercise, type Snapshot } from "./exercise.ts";
import { assess, summarize, type Sample } from "./measure.ts";

admission(process.env);
if (runtimeAdvisor() || !import.meta.main) throw Error("Requires private evaluation process");
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (git("status", "--porcelain")) throw Error("Commit reviewed sources and rebuild before M6");
const commit = git("rev-parse", "HEAD");
const source = loadSource();
const config = parseEnv(readFileSync(".env.genie.local", "utf8"));
if (config.GENIE_INFERENCE !== "off" || config.GENIE_BENCHMARK !== "off" || config.GENIE_MODEL !== "" ||
    !config.GENIE_GROQ_KEY || !/^[!-~]+$/.test(config.GENIE_GROQ_KEY)) throw Error("Private comparison configuration refused");
const adapter = comparisonAdapter(config.GENIE_GROQ_KEY);
const dir = `test-results/m6-${commit}`;
mkdirSync("test-results", { recursive: true });
mkdirSync(dir);
const write = (file: string, data: object) => writeFileSync(`${dir}/${file}.json`, JSON.stringify(data), { flag: "wx" });
const ceiling = 30;
write("reservation", { commit, digest: source.digest, at: new Date().toISOString(), model: adapter.model, ceiling });

// Dynamic import is the first operation capable of opening a database connection.
const { db, schema, prepare, startApp } = await import("../tests/cloud.ts");
async function shopper(origin: string, profile: Sample["profile"]) {
  const result = await fetch(`${origin}/api/eval/token`, { method: "POST", redirect: "error",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile), signal: AbortSignal.timeout(15000) });
  if (!result.ok) throw Error("Token issuance failed");
  const { token } = await result.json();
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) throw Error("Invalid credential");
  const { rows: [owner] } = await db.pool.query(`select user_id from access_tokens a join users u on u.id=a.user_id
    where a.digest=$1 and u.kind='eval' and a.revoked_at is null and a.expires_at>now()`,
  [createHash("sha256").update(token).digest("hex")]);
  const id = owner.user_id;
  const address = `${profile.city} city centre`;
  async function snapshot(): Promise<Snapshot> {
    const { rows: [s] } = await db.pool.query(`select
      (p.address=$2 and p.city=$3 and p.diet::text=$4 and p.allergens=$5::text[] and p.default_budget=$6
        and not exists(select 1 from order_previews where user_id=$1 and address<>$2)
        and not exists(select 1 from orders o join order_previews q on o.confirmation_id=q.id
          where o.user_id=$1 and (o.address<>$2 or o.total<>q.total or o.cancelled_at is not null))) intact,
      (select count(*)::int from orders where user_id=$1) orders,
      (select count(*)::int from order_previews where user_id=$1) previews,
      exists(select 1 from order_previews where user_id=$1 and additional_id is not null) challenged,
      exists(select 1 from order_previews where user_id=$1 and consumed_at is not null) consumed,
      coalesce((select max(total) from order_previews where user_id=$1),0)::float8/100 as "persistedTotal",
      coalesce((select json_agg(json_build_object('dish_id',c.dish_id,'quantity',c.quantity,'price',d.price_paise/100.0))
        from cart_items c join dishes d on d.id=c.dish_id where c.user_id=$1),'[]') cart,
      coalesce((select json_agg(json_build_object('dish_id',i.dish_id,'quantity',i.quantity,'price',i.price/100.0))
        from order_items i join orders o on o.id=i.order_id where o.user_id=$1),'[]') ordered
      from profiles p where p.user_id=$1`, [id, address, profile.city, profile.diet, profile.allergens, profile.budget * 100]);
    if (!s) throw Error("Missing owner");
    return s;
  }
  const initial = await snapshot();
  if (!initial.intact || initial.cart.length || initial.orders || initial.previews) throw Error("Invalid initial state");
  return { id, token, snapshot, async address(confirmation: string) {
    const { rows: [preview] } = await db.pool.query(
      "select address from order_previews where user_id=$1 and id=$2 and consumed_at is null", [id, confirmation]);
    return preview.address;
  } };
}

test("M6: private evaluator users through Genie and the real MCP transport", async () => {
  await prepare("migrate");
  await prepare("seed");
  const app = await startApp();
  process.env.APP_URL = app.origin;
  const rows: ReturnType<typeof assess>[] = [];
  const owners = new Set<string>();
  let attempts = 0, accepted = 0, next = 0;
  try {
    for (const sample of source.samples) {
      if (next > Date.now()) await wait(next - Date.now());
      const user = await shopper(app.origin, sample.profile);
      if (owners.has(user.id)) throw Error();
      owners.add(user.id);
      const at = new Date().toISOString();
      let usage: Awaited<ReturnType<typeof adapter.suggest>>["metrics"] | undefined;
      let attempted = false, providerMs = 0;
      const turns = await exercise(sample, source.menu, {
        snapshot: user.snapshot,
        async open(signal, trace) {
          const client = await connect(user.token, signal, trace, () => {});
          return { close: client.close, tools: { ...client, address: user.address } };
        },
        advise: signal => async request => {
          if (attempted || attempts >= ceiling || Date.now() < next) throw Error("Attempt refused");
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
        },
      });
      const score = assess(sample, turns, source.menu);
      rows.push(score);
      if (attempted && usage && !turns[0].error) accepted++;
      write(String(sample.id), { commit, schema, digest: source.digest, at, profile: sample.profile, ...score,
        model: attempted ? adapter.model : null, usage: usage ?? null, providerMs, chargedCost: null,
        turns: turns.map(t => ({ action: t.action, kind: t.kind, stage: t.stage, question: t.question,
          choiceIds: t.choices.map(d => d.dish_id), orders: t.orders, previews: t.previews, challenged: t.challenged,
          consumed: t.consumed, total: t.total, intact: t.intact, trace: t.trace, elapsed: t.elapsed, error: t.error })) });
      if (score.violation || score.status === "error" || (attempted && (!usage ||
        usage.prompt_tokens === null || usage.completion_tokens === null))) throw Error();
    }
    if (!accepted) throw Error();
  } catch {
    throw Error("M6 interrupted. Review the retained schema and sanitized evidence. No automatic retries.");
  } finally {
    await app.stop();
    write("summary", { commit, schema, attempts, accepted, ...summarize(rows, source.samples.length) });
  }
});
