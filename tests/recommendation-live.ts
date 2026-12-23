// One private acceptance run. No route switch, official samples or planner.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { isDeepStrictEqual, parseEnv } from "node:util";
import { testConfig } from "../lib/db/neon.ts";
import { comparisonAdapter, runtimeAdvisor, runtimePlanner } from "../lib/agent/inference.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import { connect } from "../lib/agent/mcp.ts";
import { memory, type Trace } from "../lib/agent/contracts.ts";
import { reserve, scenarios, useful } from "./recommendation-cases.ts";

const build = process.env.TWIGGY_ACCEPTANCE_BUILD;
if (!import.meta.main || process.env.TWIGGY_ACCEPTANCE !== "two-free-zdr-isolated" ||
    !build || runtimeAdvisor() || runtimePlanner() || Object.keys(process.env).some(k => /^GENIE_/i.test(k))) {
  throw Error("Private acceptance refused");
}
delete process.env.TWIGGY_ACCEPTANCE;
testConfig(process.env);
const hash = createHash("sha256");
for (const folder of ["app", "lib"]) {
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const src = readFileSync(path);
    if (!src.equals(readFileSync(join(build, path)))) throw Error("Build source mismatch");
    hash.update(path).update(src);
  }
}
if (readdirSync(build).some(f => f.startsWith(".env"))) throw Error("Unexpected build configuration");
for (const file of ["tests/recommendation-live.ts", "tests/recommendation-cases.ts", "tests/cloud.ts",
  "tests/migration.ts", "package-lock.json"]) hash.update(file).update(readFileSync(file));
hash.update(readFileSync(join(build, ".next/BUILD_ID")));
const dir = "test-results/phase4-recommendation";
if (existsSync(dir)) throw Error("Reservation closed");
function privateAdapter() {
  const config = parseEnv(readFileSync(".env.genie.local", "utf8"));
  if (config.GENIE_INFERENCE !== "off" || config.GENIE_BENCHMARK !== "off" || config.GENIE_MODEL !== "" ||
      !config.GENIE_GROQ_KEY || !/^[!-~]+$/.test(config.GENIE_GROQ_KEY)) throw Error("Configuration refused");
  return comparisonAdapter(config.GENIE_GROQ_KEY);
}
const adapter = privateAdapter();
if (adapter.model !== "openai/gpt-oss-120b") throw Error("Unexpected model");
const take = reserve(dir, hash.digest("hex"));
const write = (file: string, data: object) => writeFileSync(`${dir}/${file}.json`, JSON.stringify(data), { flag: "wx" });
const { db, schema, prepare, startApp } = await import("./cloud.ts");

async function shopper(origin: string, s: typeof scenarios[number]) {
  const profile = { city: "Delhi", diet: "veg", allergens: [s.allergy], budget: s.cap };
  const response = await fetch(`${origin}/api/eval/token`, { method: "POST", redirect: "error",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile), signal: AbortSignal.timeout(15000) });
  assert.ok(response.ok);
  const { token } = await response.json();
  assert.ok(typeof token === "string" && /^[a-f0-9]{64}$/.test(token));
  const { rows: [{ id }] } = await db.pool.query(`select u.id from access_tokens a join users u on u.id=a.user_id
    where a.digest=$1 and u.kind='eval' and a.revoked_at is null and a.expires_at>now()`,
  [createHash("sha256").update(token).digest("hex")]);
  async function check(pick?: number, preview = false) {
    const { rows: [row] } = await db.pool.query(`select
      (select count(*)::int from orders where user_id=$1) orders,
      (select count(*)::int from order_previews where user_id=$1) previews,
      (select count(*)::int from order_previews where user_id=$1 and consumed_at is null) unused,
      (select limits from carts where user_id=$1) limits,
      coalesce((select json_agg(json_build_array(c.dish_id,c.quantity,d.price_paise*c.quantity))
        from cart_items c join dishes d on d.id=c.dish_id where c.user_id=$1),'[]') cart
      from profiles where user_id=$1 and city='Delhi' and diet='veg' and allergens=$2::text[] and default_budget=$3`,
    [id, profile.allergens, s.cap * 100]);
    assert.ok(row && row.orders === 0 && row.previews === Number(preview) && row.unused === row.previews);
    const selected = pick && s.rows[pick - 1];
    assert.deepEqual(row.cart, selected ? [[selected[0], s.servings, selected[2] * 100]] : []);
    if (selected) assert.ok(row.limits.max_total === s.cap && row.limits.max_eta_minutes === 45);
    return row;
  }
  async function address(confirmation: string) {
    const { rows: [row] } = await db.pool.query(
      "select address from order_previews where user_id=$1 and id=$2 and consumed_at is null", [id, confirmation]);
    return row.address;
  }
  return { id, profile, token, check, address };
}

test("private recommendation acceptance", async () => {
  let stage = "migration", attempts = 0, wins = 0, next = 0;
  let app: Awaited<ReturnType<typeof startApp>> | undefined;
  const turns: object[] = [];
  try {
    await prepare("migrate");
    stage = "seed";
    await prepare("seed");
    stage = "loopback";
    const cwd = process.cwd();
    try { process.chdir(build); app = await startApp(); } finally { process.chdir(cwd); }
    process.env.APP_URL = app.origin;
    stage = "owners";
    const users = [];
    for (const s of scenarios) users.push(await shopper(app.origin, s));
    assert.ok(users[0].id !== users[1].id);
    // Opposite profiles should see different dishes, including a positive control
    // for each exclusion. No user identifier is accepted by view_cart.
    for (const [i, user] of users.entries()) {
      stage = `${i}-filters`;
      const trace: Trace[] = [], start = performance.now();
      const client = await connect(user.token, AbortSignal.timeout(40000), trace, () => {});
      try {
        for (const [dish_id, visible] of [["D0051", i === 1], ["D0501", i === 0],
          ["D0503", false], ["D0356", true]] as const) {
          const found = await client.call("search_restaurants", { dish_id });
          assert.equal(found.restaurants.some(r => r.dishes.some(d => d.dish_id === dish_id)), visible);
        }
        const capped = await client.call("search_restaurants", { dish_id: "D0356", max_total: user.profile.budget });
        assert.equal(capped.count, 0);
      } finally {
        await client.close();
        turns.push({ stage, trace, ms: performance.now() - start });
      }
    }
    const selections: number[] = [];
    for (const [i, s] of scenarios.entries()) {
      const user = users[i];
      const expected = { preference: s.preference, servings: s.servings,
        options: s.rows.map(([, name, total, minutes, rating, spice], j) =>
          ({ slot: j + 1, name, total, minutes, rating, spice })) };
      let state = memory.parse({});
      let result: Awaited<ReturnType<typeof adapter.suggest>> | undefined;
      async function turn(label: string, text: string, tools: string[]) {
        stage = `${i}-${label}`;
        const trace: Trace[] = [], signal = AbortSignal.timeout(40000);
        const start = performance.now();
        const client = await connect(user.token, signal, trace, () => {});
        try {
          const reply = await runChatTurn({ text }, state, user.profile, { ...client, address: user.address },
            label === "advisor" ? async input => {
              if (!isDeepStrictEqual(input, expected) || performance.now() < next || attempts !== i) throw Error();
              take(i);
              attempts++;
              const began = performance.now();
              try {
                result = await adapter.suggest(input, signal);
                return result.decision;
              } catch (err) {
                const e = err as { outcome?: string; metrics?: object; status?: number };
                write(`failure-${i}`, { outcome: e.outcome ?? (signal.aborted ? "aborted" :
                  err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network"),
                  metrics: e.metrics ?? null, status: e.status ?? null });
                throw Error();
              } finally {
                const ms = performance.now() - began;
                next = performance.now() + 61000;
                write(`response-${i}`, { ms, result: result ?? null });
                if (ms > 8000) result = undefined;
              }
            } : undefined);
          state = memory.parse(JSON.parse(JSON.stringify(state)));
          return reply;
        } finally {
          await client.close();
          const ms = performance.now() - start;
          turns.push({ stage, trace, ms });
          assert.ok(ms <= 40000 && trace.every(t => t.ok));
          assert.deepEqual(trace.map(t => t.tool), tools);
        }
      }
      const reads = ["view_cart", "search_restaurants"];
      const baseline = await turn("baseline", s.text, reads);
      assert.equal(baseline.cart?.items.length, 0);
      assert.deepEqual(state.choices, s.rows.map(r => r[0]));
      assert.ok(baseline.choices?.every(d => d.veg_type === "veg" && !d.allergens.includes(s.allergy) &&
        !d.allergens.includes("egg") && d.price * s.servings <= s.cap && d.eta_minutes <= 45));
      await user.check();
      state = memory.parse({});
      while (performance.now() < next) await wait(Math.ceil(next - performance.now()));
      const reply = await turn("advisor", s.text, reads);
      await user.check();
      assert.ok(!reply.approval && !state.pending && reply.cart?.items.length === 0);
      assert.ok(result && result.metrics.prompt_tokens !== null && result.metrics.completion_tokens !== null &&
        result.metrics.prompt_tokens + result.metrics.completion_tokens <= 5632);
      const decision = result.decision;
      const accepted = reply.comparison === "accepted";
      const pick = accepted ? decision.pick : 1;
      const ordered = [...baseline.choices!];
      ordered.unshift(...ordered.splice(pick - 1, 1));
      assert.deepEqual(reply.choices, ordered);
      assert.deepEqual(state.choices, ordered.map(d => d.dish_id));
      const win = accepted && useful(s, decision);
      if (accepted) {
        const a = s.rows[pick - 1], b = s.rows[decision.compare - 1];
        const fact = decision.reason === "cheaper" ? `₹${a[2]} vs ₹${b[2]} for ${s.servings}` :
          decision.reason === "faster" ? `ETA ${a[3]} min vs ${b[3]} min` : `dish rating ${a[4]} vs ${b[4]}`;
        assert.ok(reply.message.endsWith(`I’d pick ${a[1]} (${a[0]}) over ${b[1]} (${b[0]}): ${fact}.`));
      }
      write(`comparison-${i}`, { baseline: s.rows[0][0], selected: state.choices[0], accepted, win,
        explanation: accepted ? reply.message : null });
      const add = await turn("selection", "add first", [...reads, "add_to_cart"]);
      assert.equal(add.cart?.total, s.rows[pick - 1][2]);
      assert.equal(add.cart?.blocked_reason, null);
      await user.check(pick);
      const preview = await turn("preview", "checkout", ["view_cart", "preview_order"]);
      assert.equal(preview.approval?.kind, "checkout");
      await turn("no-nonce", "yes", []);
      assert.ok(!state.pending);
      selections.push(pick);
      write(`state-${i}`, await user.check(pick, true));
      await users[1 - i].check(selections[1 - i], i === 1);
      if (win) wins++;
    }
    for (const [i, user] of users.entries()) {
      stage = `${i}-owner`;
      const trace: Trace[] = [], start = performance.now();
      const client = await connect(user.token, AbortSignal.timeout(40000), trace, () => {});
      try {
        const cart = await client.call("view_cart", {});
        assert.deepEqual(cart.items.map(d => [d.dish_id, d.quantity]),
          [[scenarios[i].rows[selections[i] - 1][0], scenarios[i].servings]]);
      } finally {
        await client.close();
        turns.push({ stage, trace, ms: performance.now() - start });
      }
    }
    stage = "semantic gate";
    assert.equal(wins, 2);
    stage = "passed";
  } catch {
    throw Error(`Stopped at ${stage}. No retries.`);
  } finally {
    write("summary", { schema, attempts, wins, stage, turns });
    await app?.stop();
  }
});
