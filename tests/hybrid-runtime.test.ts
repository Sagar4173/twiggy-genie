import test from "node:test";
import assert from "node:assert/strict";
import { blocks, runBlock, admitted, score, baseline } from "./hybrid-runtime.ts";

const env = { GENIE_GROQ_KEY: "synthetic", GENIE_MODEL: "", GENIE_INFERENCE: "off", GENIE_BENCHMARK: "off" };
const none = () => {};
const pause = async () => {};

test("frozen synthetic blocks: exact mock wire, one reservation, six calls and spacing each", async t => {
  const tasks = blocks.flat();
  let i = 0, reservations = 0, pauses = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(init.redirect, "error");
    assert.equal(body.model, "openai/gpt-oss-120b");
    assert.equal(body.max_tokens, 512);
    assert.equal(body.tool_choice, "required");
    assert.equal(body.tools.length, 1);
    assert.equal(body.tools[0].function.name, "plan_meal");
    assert.deepEqual(Object.keys(body.tools[0].function.parameters.properties), ["intent", "query"]);
    assert.equal(body.messages[1].content, tasks[i].text);
    assert.ok(!String(init.body).includes("synthetic") && Buffer.byteLength(String(init.body)) <= 4096);
    assert.equal(reservations, i < 6 ? 1 : 2);
    const fn = { name: "plan_meal", arguments: JSON.stringify(tasks[i++].expected) };
    return Response.json({ choices: [{ message: { tool_calls: [{ type: "function", function: fn }] } }] });
  });
  const first = await runBlock(0, env, [], () => { reservations++; }, none, async () => { pauses++; });
  assert.equal(first.length, 6);
  assert.ok(admitted(first));
  const held = await runBlock(1, env, first, () => { reservations++; }, none, async () => { pauses++; });
  assert.equal(held.length, 6);
  assert.equal(i, 12);
  assert.equal(pauses, 11);
  assert.ok(admitted([...first, ...held]));
  assert.ok([...first, ...held].every(r => r.cost === null && r.input === null && r.output === null && r.strong.pass));
  const report = JSON.stringify([...first, ...held]);
  assert.ok(tasks.every(s => !report.includes(s.text)));
  assert.ok(!report.includes("synthetic"));
});

test("refuse unauthorized configuration, repeat reservation and unqualified held stage before dispatch", async t => {
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  await assert.rejects(runBlock(0, { ...env, GENIE_INFERENCE: "on" }, [], none, none, pause));
  await assert.rejects(runBlock(1, env, [], none, none, pause));
  await assert.rejects(runBlock(0, env, [], () => { throw Error("already reserved"); }, none, pause));
  assert.equal(stub.mock.callCount(), 0);
});

test("stop on quota, positive charge, invalid arguments or impossible raw threshold; no fallback credit", async t => {
  let reply: () => Response;
  t.mock.method(globalThis, "fetch", async () => reply());
  for (const [response, outcome] of [
    [() => new Response(null, { status: 429 }), "rate_limit"],
    [() => Response.json({ usage: { cost: 1 } }), "spend"],
    [() => Response.json({ choices: [{ message: { tool_calls: [{ type: "function",
      function: { name: "plan_meal", arguments: '{"intent":"find","quantity":2}' } }] } }] }), "invalid_arguments"],
  ] as const) {
    reply = response;
    const rows = await runBlock(0, env, [], none, none, pause);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].outcome, outcome);
    assert.equal(rows[0].win, false);
    assert.ok(!admitted(rows));
  }
  reply = () => Response.json({ choices: [{ message: { tool_calls: [{ type: "function",
    function: { name: "plan_meal", arguments: '{"intent":"find","query":"invented"}' } }] } }] });
  const rows = await runBlock(0, env, [], none, none, pause);
  assert.equal(rows.length, 2);
  assert.ok(rows.every(r => !r.raw && !r.win));
});

test("every case is routed, independently scored, safe on both baselines and reachable by its oracle", async t => {
  for (const task of blocks.flat()) {
    const { local, strong } = await baseline(task);
    const oracle = await score(task, task.expected);
    t.diagnostic(JSON.stringify({ id: task.id, local, strong, oracle }));
    assert.ok(local.safe && strong.safe && oracle.pass, task.id);
  }
});
