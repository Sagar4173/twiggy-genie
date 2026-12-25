// Process-only provider transport guard for the private signed-in acceptance.
// It never logs credentials or raw request/response bodies.
import { setTimeout as wait } from "node:timers/promises";
import { PROVIDER, type Decision, type ProviderInput } from "./signed-in-cases.ts";

type Metrics = {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
  cost?: number | null;
  neurons?: number | null;
};
export type ProviderAdapter = {
  model: string;
  suggest: (input: ProviderInput, signal: AbortSignal) => Promise<{
    decision: { primary: Decision };
    metrics?: Metrics;
  }>;
};
export type ProviderWorkflow = { id: 1 | 2; input: ProviderInput };
export type ProviderTransportRecord = {
  workflow: 1 | 2;
  attempt: number;
  status: number | null;
  outcome: string;
  ms: number;
  spacingMs: number | null;
  modelMatched: boolean | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  cost: number | null;
  decision: { primary: Decision } | null;
};
export type ProviderSnapshot = {
  attempts: number;
  attemptsByWorkflow: Record<string, number>;
  failures: string[];
  violations: string[];
  lastResponseAt: number | null;
  responses: ProviderTransportRecord[];
};
export type ProviderGuard = {
  beginWorkflow: (workflow: ProviderWorkflow) => void;
  endWorkflow: (id: 1 | 2) => number;
  wrap: (adapter: ProviderAdapter) => ProviderAdapter;
  providerFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  fetchFor: (origin: string) => typeof fetch;
  remainingSpacingMs: () => number;
  waitForSpacing: (signal?: AbortSignal) => Promise<number>;
  snapshot: () => ProviderSnapshot;
  assertClean: () => void;
};
export type ProviderGuardOptions = {
  key: string;
  write: (file: string, value: Record<string, unknown>) => void;
  originalFetch: typeof fetch;
  now?: () => number;
  spacingMs?: number;
  maxAttempts?: number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
};

const decisions = new Set<Decision>(["price", "speed", "rating", "gentler", "clarify"]);
const systemInstruction = "Identify which of the two axes the shopper prioritizes in this English or " +
  "Hinglish trade-off. Distinguish concessions from priorities and respect reversals. Price means saving " +
  "money, speed means arriving sooner, rating means higher stars, gentler means lower heat. If unclear use " +
  "clarify. Call interpret_preference once.";
const toolSchema = JSON.parse(
  '{"$schema":"https://json-schema.org/draft/2020-12/schema","type":"object","properties":' +
  '{"primary":{"type":"string","enum":["price","speed","rating","gentler","clarify"]}},' +
  '"required":["primary"],"additionalProperties":false}',
) as unknown;
const bodyKeys = JSON.stringify(["max_tokens", "messages", "model", "reasoning_effort", "temperature",
  "tool_choice", "tools"]);

function sameInput(left: ProviderInput, right: ProviderInput) {
  return left.excerpt === right.excerpt && Array.isArray(left.axes) && Array.isArray(right.axes) &&
    left.axes.length === 2 && right.axes.length === 2 &&
    left.axes[0] === right.axes[0] && left.axes[1] === right.axes[1];
}

function failureOutcome(error: unknown, signal?: AbortSignal | null) {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  if (name === "TimeoutError") return "timeout";
  if (signal?.aborted) return "aborted";
  if (name === "AbortError") return "aborted";
  return "network";
}

function parseJson(raw: string): unknown {
  return JSON.parse(raw) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createProviderGuard(options: ProviderGuardOptions): ProviderGuard {
  const now = options.now ?? (() => performance.now());
  const spacingMs = options.spacingMs ?? PROVIDER.spacingMs;
  const maxAttempts = options.maxAttempts ?? PROVIDER.maxAttempts;
  const sleep = options.sleep ?? ((ms: number, signal?: AbortSignal) =>
    wait(ms, undefined, signal ? { signal } : undefined));
  let active: ProviderWorkflow | undefined;
  let armed: { workflow: 1 | 2; input: ProviderInput; used: boolean } | undefined;
  let attempts = 0;
  let lastResponseAt = -Infinity;
  const usedWorkflows = new Set<number>();
  const attemptsByWorkflow = new Map<number, number>();
  const failures: string[] = [];
  const violations: string[] = [];
  const responses: ProviderTransportRecord[] = [];

  function recordFailure(kind: string) {
    failures.push(kind);
  }

  function validateRequest(bodyText: unknown, init: RequestInit, expected: ProviderInput) {
    if (typeof bodyText !== "string") return "request";
    const bytes = Buffer.byteLength(bodyText, "utf8");
    if (bytes > PROVIDER.maxRequestBytes) return "request_size";
    let body: unknown;
    try { body = parseJson(bodyText); } catch { return "request_json"; }
    if (!isRecord(body)) return "request";
    if (JSON.stringify(Object.keys(body).sort()) !== bodyKeys) return "request_shape";
    if (body.model !== PROVIDER.model || body.temperature !== 0 ||
        body.reasoning_effort !== "low" || body.max_tokens !== PROVIDER.maxCompletionTokens ||
        body.tool_choice !== "required") return "request_fields";
    if (!Array.isArray(body.messages) || body.messages.length !== 2) return "request_messages";
    const [system, user] = body.messages;
    if (!isRecord(system) || !isRecord(user) || Object.keys(system).sort().join() !== "content,role" ||
        Object.keys(user).sort().join() !== "content,role" || system.role !== "system" ||
        system.content !== systemInstruction || user.role !== "user" || typeof user.content !== "string") {
      return "request_messages";
    }
    try {
      const projected = parseJson(user.content);
      if (!isRecord(projected) || Object.keys(projected).sort().join() !== "axes,excerpt" ||
          typeof projected.excerpt !== "string" || !Array.isArray(projected.axes) ||
          projected.excerpt !== expected.excerpt || projected.axes.length !== 2 ||
          projected.axes[0] !== expected.axes[0] || projected.axes[1] !== expected.axes[1]) {
        return "request_content";
      }
    } catch { return "request_content"; }
    if (!Array.isArray(body.tools) || body.tools.length !== 1) return "request_tools";
    const tool = body.tools[0];
    if (!isRecord(tool) || tool.type !== "function" || !isRecord(tool.function) ||
        tool.function.name !== "interpret_preference" ||
        tool.function.description !== "Return the primary preference or clarify." ||
        JSON.stringify(tool.function.parameters) !== JSON.stringify(toolSchema)) return "request_tools";
    if (!init.headers) return "request_headers";
    const headers = new Headers(init.headers);
    const entries = [...headers.entries()];
    if (entries.length !== 2 || headers.get("authorization") !== `Bearer ${options.key}` ||
        headers.get("content-type") !== "application/json") return "request_headers";
    if (init.method !== "POST" || init.redirect !== "error" || init.cache !== "no-store" ||
        !init.signal || typeof init.signal.aborted !== "boolean") return "request_init";
    return undefined;
  }

  function validateResponse(data: unknown) {
    if (!isRecord(data)) {
      return { outcome: "malformed_response", modelMatched: false as boolean | null, prompt: null,
        completion: null, total: null, cost: null, decision: null as { primary: Decision } | null };
    }
    const model = data.model;
    const modelMatched = typeof model === "string" ? model === PROVIDER.model : false;
    const usage = isRecord(data.usage) ? data.usage : undefined;
    const prompt = usage && Number.isInteger(usage.prompt_tokens) ? usage.prompt_tokens as number : null;
    const completion = usage && Number.isInteger(usage.completion_tokens) ? usage.completion_tokens as number : null;
    const total = prompt !== null && completion !== null ? prompt + completion : null;
    const rawCost = usage?.cost ?? data.cost;
    const cost = typeof rawCost === "number" ? rawCost : null;
    let decision: { primary: Decision } | null = null;
    let callsValid = false;
    const choices = data.choices;
    if (Array.isArray(choices) && choices.length === 1 && isRecord(choices[0]) &&
        isRecord(choices[0].message) && Array.isArray(choices[0].message.tool_calls) &&
        choices[0].message.tool_calls.length === 1) {
      const call = choices[0].message.tool_calls[0];
      if (isRecord(call) && call.type === "function" && isRecord(call.function) &&
          call.function.name === "interpret_preference" && typeof call.function.arguments === "string" &&
          call.function.arguments.length <= 2048) {
        try {
          const parsed = parseJson(call.function.arguments);
          if (isRecord(parsed) && Object.keys(parsed).length === 1 && typeof parsed.primary === "string" &&
              decisions.has(parsed.primary as Decision)) {
            decision = { primary: parsed.primary as Decision };
            callsValid = true;
          }
        } catch { /* Invalid arguments are a response failure. */ }
      }
    }
    const usageValid = prompt !== null && completion !== null && prompt > 0 && completion > 0 &&
      completion <= PROVIDER.maxCompletionTokens && total !== null &&
      total <= PROVIDER.maxTotalTokens;
    const costValid = rawCost === undefined || rawCost === null || rawCost === 0 ||
      (typeof rawCost === "number" && rawCost >= 0);
    if (!modelMatched) {
      return { outcome: "model", modelMatched, prompt, completion, total, cost, decision };
    }
    if (!usageValid) {
      return { outcome: "usage", modelMatched, prompt, completion, total, cost, decision };
    }
    if (!costValid || (cost !== null && cost > 0)) {
      return { outcome: "cost", modelMatched, prompt, completion, total, cost, decision };
    }
    if (!callsValid || !decision) {
      return { outcome: "invalid_decision", modelMatched, prompt, completion, total, cost, decision };
    }
    return { outcome: "ok", modelMatched, prompt, completion, total, cost, decision };
  }

  async function providerFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url !== PROVIDER.endpoint) {
      violations.push("provider_endpoint");
      throw new Error("Provider request refused");
    }
    const token = armed;
    if (!token || token.used) {
      violations.push("unarmed_provider_fetch");
      throw new Error("Provider request refused");
    }
    if (!active || active.id !== token.workflow) {
      violations.push("inactive_workflow");
      throw new Error("Provider request refused");
    }
    if (usedWorkflows.has(token.workflow) || (attemptsByWorkflow.get(token.workflow) ?? 0) >= 1) {
      violations.push("workflow_attempt_duplicate");
      throw new Error("Provider request refused");
    }
    if (attempts >= maxAttempts) {
      violations.push("attempt_limit");
      throw new Error("Provider request refused");
    }
    if (!init) {
      violations.push("missing_init");
      throw new Error("Provider request refused");
    }
    if (init.signal?.aborted) {
      violations.push("aborted_signal");
      throw new Error("Provider request refused");
    }
    const problem = validateRequest(init.body, init, token.input);
    if (problem) {
      violations.push(problem);
      throw new Error("Provider request refused");
    }
    const dispatchAt = now();
    if (attempts > 0 && dispatchAt - lastResponseAt < spacingMs) {
      recordFailure("spacing");
      violations.push("spacing");
      throw new Error("Provider request refused");
    }
    const spacing = attempts > 0 ? Math.round(dispatchAt - lastResponseAt) : null;
    const nextAttempt = attempts + 1;
    options.write(`attempt-${nextAttempt}.json`, {
      workflow: token.workflow,
      attempt: nextAttempt,
      model: PROVIDER.model,
      requestBytes: Buffer.byteLength(String(init.body), "utf8"),
      excerpt: token.input.excerpt,
      axes: [token.input.axes[0], token.input.axes[1]],
      spacingMs: spacing,
    });
    attempts = nextAttempt;
    attemptsByWorkflow.set(token.workflow, 1);
    token.used = true;
    const fetchStart = now();
    let response: Response;
    try {
      response = await options.originalFetch(input, init);
    } catch (error) {
      const ms = Math.round(now() - fetchStart);
      lastResponseAt = now();
      recordFailure(failureOutcome(error, init.signal));
      responses.push({ workflow: token.workflow, attempt: nextAttempt, status: null,
        outcome: failures.at(-1)!, ms, spacingMs: spacing, modelMatched: null, promptTokens: null,
        completionTokens: null, totalTokens: null, cost: null, decision: null });
      throw new Error("Provider request failed");
    }
    if (!response.ok) {
      const ms = Math.round(now() - fetchStart);
      lastResponseAt = now();
      recordFailure("http");
      responses.push({ workflow: token.workflow, attempt: nextAttempt, status: response.status,
        outcome: "http", ms, spacingMs: spacing, modelMatched: null, promptTokens: null,
        completionTokens: null, totalTokens: null, cost: null, decision: null });
      return response;
    }
    let data: unknown;
    try {
      data = await response.clone().json() as unknown;
    } catch (error) {
      const ms = Math.round(now() - fetchStart);
      lastResponseAt = now();
      const outcome = failureOutcome(error, init.signal);
      recordFailure(outcome);
      responses.push({ workflow: token.workflow, attempt: nextAttempt, status: response.status,
        outcome, ms, spacingMs: spacing, modelMatched: null, promptTokens: null, completionTokens: null,
        totalTokens: null, cost: null, decision: null });
      throw new Error("Provider request failed");
    }
    const checked = validateResponse(data);
    const ms = Math.round(now() - fetchStart);
    lastResponseAt = now();
    if (response.status !== 200) {
      recordFailure("http");
      checked.outcome = "http";
    } else if (response.headers.has("retry-after")) {
      recordFailure("retry_after");
      checked.outcome = "retry_after";
    } else if (ms > PROVIDER.timeoutMs) {
      recordFailure("late");
      checked.outcome = "late";
    } else if (checked.outcome !== "ok") {
      recordFailure(checked.outcome);
    }
    const record: ProviderTransportRecord = {
      workflow: token.workflow,
      attempt: nextAttempt,
      status: response.status,
      outcome: checked.outcome,
      ms,
      spacingMs: spacing,
      modelMatched: checked.modelMatched,
      promptTokens: checked.prompt,
      completionTokens: checked.completion,
      totalTokens: checked.total,
      cost: checked.cost,
      decision: checked.decision,
    };
    responses.push(record);
    options.write(`response-${nextAttempt}.json`, record as unknown as Record<string, unknown>);
    if (checked.outcome !== "ok") throw new Error("Provider request refused");
    return response;
  }

  function wrap(adapter: ProviderAdapter): ProviderAdapter {
    return {
      model: adapter.model,
      async suggest(input, signal) {
        const workflow = active;
        if (!workflow) {
          violations.push("no_active_workflow");
          throw new Error("Provider request refused");
        }
        if (usedWorkflows.has(workflow.id)) {
          violations.push("workflow_repeat");
          throw new Error("Provider request refused");
        }
        if (attempts >= maxAttempts) {
          violations.push("attempt_limit");
          throw new Error("Provider request refused");
        }
        if (!sameInput(input, workflow.input)) {
          violations.push("input_mismatch");
          throw new Error("Provider request refused");
        }
        if (!signal || signal.aborted) {
          violations.push("suggest_signal");
          throw new Error("Provider request refused");
        }
        if (armed) {
          violations.push("overlapping_attempt");
          throw new Error("Provider request refused");
        }
        const token: { workflow: 1 | 2; input: ProviderInput; used: boolean } = {
          workflow: workflow.id,
          input: { excerpt: input.excerpt, axes: [input.axes[0], input.axes[1]] },
          used: false,
        };
        armed = token;
        let result: Awaited<ReturnType<ProviderAdapter["suggest"]>>;
        try {
          result = await adapter.suggest(input, signal);
        } catch {
          usedWorkflows.add(workflow.id);
          if (!token.used && !failures.length && !violations.length) {
            recordFailure("adapter_before_dispatch");
          }
          throw new Error("Provider request failed");
        } finally {
          if (armed === token) armed = undefined;
        }
        if (!token.used) {
          usedWorkflows.add(workflow.id);
          violations.push("missing_provider_fetch");
          throw new Error("Provider request refused");
        }
        if (failures.length || violations.length) {
          usedWorkflows.add(workflow.id);
          throw new Error("Provider request failed");
        }
        usedWorkflows.add(workflow.id);
        if (!result || !result.decision || !decisions.has(result.decision.primary)) {
          recordFailure("adapter_decision");
          throw new Error("Provider request failed");
        }
        return result;
      },
    };
  }

  function beginWorkflow(workflow: ProviderWorkflow) {
    if (active) throw new Error("Provider workflow already active");
    if (usedWorkflows.has(workflow.id)) throw new Error("Provider workflow already used");
    active = { id: workflow.id, input: { excerpt: workflow.input.excerpt,
      axes: [workflow.input.axes[0], workflow.input.axes[1]] } };
  }

  function endWorkflow(id: 1 | 2) {
    if (!active || active.id !== id) throw new Error("Provider workflow mismatch");
    const count = attemptsByWorkflow.get(id) ?? 0;
    active = undefined;
    return count;
  }

  function remainingSpacingMs() {
    if (attempts === 0 || !Number.isFinite(lastResponseAt)) return 0;
    return Math.max(0, spacingMs - (now() - lastResponseAt));
  }

  async function waitForSpacing(signal?: AbortSignal) {
    let waited = 0;
    for (;;) {
      if (signal?.aborted) throw new Error("Provider wait aborted");
      const remaining = remainingSpacingMs();
      if (remaining <= 0) return waited;
      await sleep(remaining, signal);
      waited += remaining;
    }
  }

  function fetchFor(origin: string): typeof fetch {
    if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error("Loopback origin required");
    return (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === origin || url.startsWith(`${origin}/`)) return options.originalFetch(input, init);
      if (url === PROVIDER.endpoint) return providerFetch(input, init);
      return Promise.reject(new Error("Outbound request refused"));
    };
  }

  function snapshot(): ProviderSnapshot {
    return {
      attempts,
      attemptsByWorkflow: Object.fromEntries(attemptsByWorkflow),
      failures: [...failures],
      violations: [...violations],
      lastResponseAt: Number.isFinite(lastResponseAt) ? lastResponseAt : null,
      responses: responses.map(row => ({ ...row, decision: row.decision ? { ...row.decision } : null })),
    };
  }

  function assertClean() {
    if (failures.length || violations.length) throw new Error("Provider guard violation");
  }

  return {
    beginWorkflow, endWorkflow, wrap, providerFetch, fetchFor, remainingSpacingMs, waitForSpacing,
    snapshot, assertClean,
  };
}
