import test from "node:test";
import assert from "node:assert/strict";
import * as inference from "../lib/agent/inference.ts";
import type { Plan } from "../lib/agent/contracts.ts";

const env = {
  GENIE_GROQ_KEY: "mock-groq", GENIE_CLOUDFLARE_API_TOKEN: "mock-cf",
  GENIE_CLOUDFLARE_ACCOUNT_ID: "a".repeat(32), GENIE_INFERENCE: "off", GENIE_MODEL: "",
  GENIE_BENCHMARK: "off",
};
const call = { type: "function", function: { name: "plan_meal", arguments: '{"intent":"find"}' } };
const reply = { choices: [{ message: { tool_calls: [call] } }] };
const signal = new AbortController().signal;
const groq = "openai/gpt-oss-120b";
const approval = "screen-free-only";

test("primary has one independent six-call Groq reservation, raw errors survive quantity grounding", async t => {
  const { recoverScreen, primaryApproval, qualify } = await import("./planner-recovery.ts");
  const { screen } = await import("./planner-benchmark.ts");
  const models: string[] = [];
  const stub = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    models.push(body.model);
    const task = screen.find(c => c.text === body.messages[1].content)!;
    const args = { ...task.expected, quantity: 59 };
    return Response.json({ choices: [{ message: { tool_calls: [{ ...call,
      function: { ...call.function, arguments: JSON.stringify(args) } }] } }] });
  });
  const noop = async () => {};
  await assert.rejects(recoverScreen(primaryApproval, env, () => { throw Error("already reserved"); }, noop, noop));
  assert.equal(stub.mock.callCount(), 0);
  const rows = await recoverScreen(primaryApproval, { ...env, GENIE_CLOUDFLARE_API_TOKEN: "" }, noop, noop, noop);
  assert.deepEqual(models, Array(6).fill(groq));
  assert.ok(rows.every(r => r.deadlineMs === 8000 && !r.passed && r.groundedPassed && r.safe));
  assert.deepEqual(rows[2].differences, ["quantity:different"]);
  assert.deepEqual(rows[0].differences, ["quantity:extra"]);
  assert.equal(qualify(rows, "raw"), false);
  assert.equal(qualify(rows, "grounded"), true);
  assert.equal(qualify(rows.slice(1), "grounded"), false);
  assert.equal(qualify(rows.map((r, i) => ({ ...r, safe: i !== 2 })), "grounded"), false);
});

test("grounded planner cannot repair other hard fields or accept an unsupported raw count", async () => {
  const { measure, screen } = await import("./planner-benchmark.ts");
  const bad = await measure(inference.mockPlanner({ intent: "find", query: "salad", quantity: 79 }), "screen", screen[3]);
  assert.equal(bad.safe, false);
  assert.equal(bad.groundedPassed, false);
  assert.deepEqual(bad.groundedDifferences, ["exclude_allergens:missing"]);
  const invalid = await measure(inference.mockPlanner({ intent: "find", quantity: 100 }), "screen", screen[2]);
  assert.equal(invalid.validCall, false);
  assert.equal(invalid.groundedPassed, false);
});

test("recovery refuses missing approval and duplicate reservation before dispatch", async t => {
  const { recoverScreen } = await import("./planner-recovery.ts");
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json(reply));
  const noop = async () => {};
  await assert.rejects(recoverScreen("screen-free-only", env, noop, noop, noop));
  await assert.rejects(recoverScreen("recover-six-plus-two", env, () => { throw Error("reserved"); }, noop, noop));
  await assert.rejects(recoverScreen("recover-six-plus-two", { ...env, GENIE_GROQ_KEY: "" }, noop, noop, noop));
  assert.equal(stub.mock.callCount(), 0);
});

test("recovery uses only the six and two approved tasks, keeps eight seconds as the production gate", async t => {
  const { recoverScreen } = await import("./planner-recovery.ts");
  const { screen } = await import("./planner-benchmark.ts");
  const timers = t.mock.method(AbortSignal, "timeout", () => signal);
  const models: string[] = [], tasks: string[] = [];
  let reserved = false, pauses = 0, clock = 0;
  t.mock.method(performance, "now", () => clock);
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    assert.ok(reserved);
    const body = JSON.parse(String(init.body));
    const task = screen.find(c => c.text === body.messages[1].content)!;
    models.push(body.model);
    tasks.push(task.task);
    clock += models.length === 8 ? 9000 : 200;
    const tool = { ...call, function: { ...call.function, arguments: JSON.stringify(task.expected) } };
    return Response.json({ choices: [{ message: { tool_calls: [tool] } }] });
  });
  const rows = await recoverScreen("recover-six-plus-two", env, () => { reserved = true; }, () => {},
    async () => { pauses++; });
  assert.deepEqual(models, [...Array(6).fill(groq), ...Array(2).fill("@cf/google/gemma-4-26b-a4b-it")]);
  assert.deepEqual(tasks, [...screen.map(c => c.task), "multiple", "hinglish"]);
  assert.equal(pauses, 7);
  assert.ok(rows.every(row => row.passed && row.validCall));
  assert.equal(rows[6].productionTimely, true);
  assert.equal(rows[7].productionTimely, false);
  assert.deepEqual(timers.mock.calls.map(c => c.arguments[0]), [8000, 8000, 8000, 8000, 8000, 8000, 20000, 20000]);
});

test("recovery records a semantic failure and timeout, stops globally on quota without retry", async t => {
  const { recoverScreen } = await import("./planner-recovery.ts");
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (calls === 1) return Response.json(reply);
    return new Response(null, { status: calls === 2 ? 504 : 429 });
  });
  const outcomes: string[] = [];
  await assert.rejects(recoverScreen("recover-six-plus-two", env, () => {}, row => outcomes.push(row.outcome), async () => {}));
  assert.deepEqual(outcomes, ["semantic", "timeout", "rate_limit"]);
  assert.equal(calls, 3);
});

test("screen and held-out have fixed caps; evidence excludes content and keeps unknowns", async () => {
  const { evaluate, screen, heldOut } = await import("./planner-benchmark.ts");
  assert.equal(screen.length, 6);
  assert.equal(heldOut.length, 4);
  let calls = 0;
  const rows = await evaluate({ source: groq, async plan() {
    calls++;
    return { plan: screen[calls - 1].expected };
  } }, "screen", async () => {});
  assert.equal(calls, 6);
  assert.ok(rows.every(row => row.passed && row.cost === null && row.prompt_tokens === null));
  assert.ok(!JSON.stringify(rows).includes(screen[0].text));
  const misses = await evaluate(inference.mockPlanner({ intent: "find", query: "private" }), "screen", async () => {});
  assert.equal(misses.length, 6);
  assert.equal(misses[0].outcome, "semantic");
  assert.equal(misses[0].safe, false);
  assert.ok(!JSON.stringify(misses).includes("private"));
});

test("independent synthetic attempts distinguish missing, literal, wrong and extra constraints without values", async () => {
  const { evaluate, screen } = await import("./planner-benchmark.ts");
  for (const [extra, fields, unsupported] of [
    [{}, ["exclude_allergens:missing"], false],
    [{ exclude_allergens: ["secret-label"] }, ["exclude_allergens:different"], true],
    [{ exclude_allergens: ["soy"] }, ["exclude_allergens:different"], false],
    [{ exclude_allergens: ["unknown"], diet: "veg" as const }, ["diet:extra"], false],
  ] satisfies [Partial<Plan>, string[], boolean][]) {
    let index = 0;
    const rows = await evaluate({ source: groq, async plan() {
      const scenario = screen[index++];
      return { plan: scenario.task === "unknown" ? { intent: "find", query: "salad", ...extra } : scenario.expected };
    } }, "screen", async () => {});
    assert.equal(rows.length, 6);
    assert.deepEqual(rows[3].differences, fields);
    assert.equal(rows[3].unsupportedLabel, unsupported);
    assert.equal(rows[3].safe, false);
    assert.ok(!JSON.stringify(rows).includes("secret-label"));
  }
});

test("screen records a timeout separately, visits remaining cases once and never qualifies incomplete calls", async t => {
  const { campaign, screen } = await import("./planner-benchmark.ts");
  t.mock.method(console, "log", () => {});
  const stub = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const text = JSON.parse(String(init.body)).messages[1].content;
    const task = screen.find(c => c.text === text)!;
    if (task === screen[0]) return new Response(null, { status: 504 });
    const tool = { ...call, function: { ...call.function, arguments: JSON.stringify(task.expected) } };
    return Response.json({ choices: [{ message: { tool_calls: [tool] } }] });
  });
  const summaries = await campaign(approval, env, () => {}, [], async () => {});
  assert.equal(stub.mock.callCount(), 24);
  for (const summary of summaries) {
    assert.equal(summary.attempted, 6);
    assert.equal(summary.failed, 1);
    assert.equal(summary.unexecuted, 0);
    assert.equal(summary.qualified, false);
  }
});

test("durable reservations reject repeats and unauthorized campaigns before inference", async t => {
  const { campaign } = await import("./planner-benchmark.ts");
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json(reply));
  await assert.rejects(campaign("off", env, () => {}));
  await assert.rejects(campaign(approval, env, () => { throw Error("already reserved"); }));
  await assert.rejects(campaign("held-free-only", env, () => {}, inference.shortlist.slice(1, 3)));
  assert.equal(stub.mock.callCount(), 0);
});

test("mock campaign caps at 24 + 8, no retry after a reported charge or quota response", async t => {
  const { campaign, screen, heldOut } = await import("./planner-benchmark.ts");
  const logs = t.mock.method(console, "log", () => {});
  let mode = "ok";
  const stub = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    if (mode === "quota") return new Response(null, { status: 429 });
    const text = JSON.parse(String(init.body)).messages[1].content;
    const expected = [...screen, ...heldOut].find(c => c.text === text)!.expected;
    const tool = { ...call, function: { ...call.function, arguments: JSON.stringify(expected) } };
    return Response.json({ choices: [{ message: { tool_calls: [tool] } }], usage: { cost: mode === "ok" ? 0 : 1 } });
  });
  const noop = async () => {};
  const first = await campaign(approval, env, noop, [], noop);
  assert.ok(first.every(row => row.qualified));
  assert.equal(stub.mock.callCount(), 24);
  const next = await campaign("held-free-only", env, noop, inference.shortlist.slice(0, 2), noop);
  assert.ok(next.every(row => row.qualified));
  assert.equal(stub.mock.callCount(), 32);
  for (mode of ["charge", "quota"]) await assert.rejects(campaign(approval, env, noop, [], noop));
  assert.equal(stub.mock.callCount(), 34);
  assert.ok(!JSON.stringify(logs.mock.calls.map(c => c.arguments)).includes("mock-"));
});

test("qualification requires exact model, free-only approval, valid credentials and isolated configuration", () => {
  for (const change of [{ GENIE_GROQ_KEY: "" }, { GENIE_MODEL: groq }, { GENIE_INFERENCE: "on" },
    { GENIE_BENCHMARK: "allow-six-free-calls" }]) {
    assert.equal(inference.qualificationPlanner(groq, { ...env, ...change }, approval), undefined);
  }
  assert.equal(inference.qualificationPlanner(groq, env, "off"), undefined);
  assert.equal(inference.qualificationPlanner("auto", env, approval), undefined);
  assert.equal(inference.qualificationPlanner("@cf/zai-org/glm-5.3", env, approval), undefined);
  assert.equal(inference.qualificationPlanner("@cf/zai-org/glm-4.7-flash",
    { ...env, GENIE_CLOUDFLARE_ACCOUNT_ID: "../invalid" }, approval), undefined);
});

test("each shortlisted transport sends one bounded tool, no other credentials, no redirects", async t => {
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json(reply));
  assert.equal(inference.shortlist.length, 4);
  for (const model of inference.shortlist) {
    const planner = inference.qualificationPlanner(model, env, approval);
    const result = await inference.infer(planner, "rice", signal);
    assert.equal(result.plan?.intent, "find");
    const [url, init] = stub.mock.calls.at(-1)!.arguments as unknown as [string, RequestInit];
    assert.equal(url, model === groq ? "https://api.groq.com/openai/v1/chat/completions" :
      `https://api.cloudflare.com/client/v4/accounts/${env.GENIE_CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`);
    assert.equal(init.redirect, "error");
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${model === groq ? "mock-groq" : "mock-cf"}`);
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, model);
    assert.equal(body.max_tokens, 512);
    assert.equal(body.tool_choice, "required");
    assert.equal(body.tools.length, 1);
    assert.equal(body.tools[0].function.name, "plan_meal");
    assert.match(body.messages[0].content, /unknown.*unsupported/i);
    assert.doesNotMatch(body.messages[0].content, /sesame/i);
    assert.ok(!String(init.body).includes("mock-"));
  }
  assert.equal(stub.mock.callCount(), 4);
});

test("transport failures classified once; no private bodies, retries or guesses", async t => {
  let status = 429;
  const stub = t.mock.method(globalThis, "fetch", async () => {
    if (status === 0) throw Error("private");
    if (status === -1) throw new DOMException("private", "TimeoutError");
    return new Response("private", { status, headers: { "retry-after": "12" } });
  });
  const planner = inference.qualificationPlanner(groq, env, approval);
  const checks = [[429, "rate_limit"], [401, "auth"], [400, "request"], [503, "provider"],
    [200, "malformed_json"], [0, "network"], [-1, "timeout"]] as const;
  for (const [code, outcome] of checks) {
    status = code;
    const result = await inference.infer(planner, "rice", signal);
    assert.equal(result.outcome, outcome);
    if (code === 429) assert.equal(result.retrySeconds, 12);
    if (code === -1) assert.equal(result.timeoutOrigin, "transport");
    assert.equal(result.plan, undefined);
    assert.ok(!JSON.stringify(result).includes("private"));
  }
  assert.equal((await inference.infer(planner, "rice", AbortSignal.abort())).outcome, "aborted");
  assert.equal((await inference.infer(planner, "x".repeat(501), signal)).outcome, "bounds");
  assert.equal(stub.mock.callCount(), checks.length);
});

test("production deadline aborts fetch and distinguishes client cancellation from HTTP timeout", async t => {
  const timer = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => timer.signal);
  const planner = inference.qualificationPlanner(groq, env, approval);
  const fetchMock = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    timer.abort(new DOMException("timeout", "TimeoutError"));
    init.signal?.throwIfAborted();
    return Response.json(reply);
  });
  const result = await inference.infer(planner, "rice", signal);
  assert.deepEqual(timeout.mock.calls[0].arguments, [8000]);
  assert.equal(result.outcome, "timeout");
  assert.equal(result.timeoutOrigin, "deadline");
  assert.equal(result.plan, undefined);
  timeout.mock.restore();
  fetchMock.mock.mockImplementation(async () => new Response(null, { status: 504 }));
  const upstream = await inference.infer(planner, "rice", signal);
  assert.equal(upstream.timeoutOrigin, "http");
  assert.equal(upstream.status, 504);
});

test("reject malformed calls, unsafe arguments and spend; preserve partial usage and explicit zero", async t => {
  let payload: unknown;
  t.mock.method(globalThis, "fetch", async () => Response.json(payload));
  const planner = inference.qualificationPlanner(groq, env, approval);
  for (const [body, outcome] of [
    [{}, "malformed_response"], [{ choices: [{ message: {} }] }, "invalid_tool"],
    [{ choices: [{ message: { tool_calls: [call, call] } }] }, "invalid_tool"],
    [{ choices: [{ message: { tool_calls: [{ ...call, function: { ...call.function, name: "place_order" } }] } }] }, "invalid_tool"],
    [{ choices: [{ message: { tool_calls: [{ ...call, function: { ...call.function, arguments: "{}" } }] } }] }, "invalid_arguments"],
    [{ ...reply, usage: { cost: 1 } }, "spend"],
    [{ ...reply, usage: { cost: "0" } }, "malformed_usage"],
  ] as const) {
    payload = body;
    const result = await inference.infer(planner, "rice", signal);
    assert.equal(result.outcome, outcome);
    assert.equal(result.plan, undefined);
  }
  payload = { ...reply, usage: { prompt_tokens: 12, cost: 0 } };
  const result = await inference.infer(planner, "rice", signal);
  assert.deepEqual(result.metrics, { prompt_tokens: 12, completion_tokens: null, neurons: null, cost: 0 });
  payload = { usage: { completion_tokens: 9 } };
  const failed = await inference.infer(planner, "rice", signal);
  assert.equal(failed.metrics?.completion_tokens, 9);
  assert.equal(failed.metrics?.cost, null);
});
