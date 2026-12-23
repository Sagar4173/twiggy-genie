import { memory, type Reply, type Tools, type Trace } from "../lib/agent/contracts.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import type { Advisor } from "../lib/agent/comparison.ts";
import { assess, follow, type Sample, type Item, type Observation } from "./measure.ts";

export type Snapshot = Pick<Observation, "intact" | "orders" | "ordered" | "cart" | "challenged" |
  "consumed" | "persistedTotal" | "previews">;
type Session = {
  snapshot(): Promise<Snapshot>;
  open(signal: AbortSignal, trace: Trace[]): Promise<{ tools: Tools; close(): Promise<void> }>;
  advise?(signal: AbortSignal): Advisor;
};

export async function exercise(sample: Sample, menu: Map<string, Item>, session: Session) {
  const turns: Observation[] = [];
  const messages = { request: sample.text, select: "add first", preview: "checkout", yes: "yes", extra: "confirm total" };
  let state = memory.parse({});
  let nonce: string | undefined;
  let action: Observation["action"] | undefined = "request";
  while (action && turns.length < 5) {
    const trace: Trace[] = [];
    const started = performance.now();
    const signal = AbortSignal.timeout(40000);
    let connection: Awaited<ReturnType<Session["open"]>> | undefined;
    let reply: Reply = { message: "" };
    let error = false;
    try {
      connection = await session.open(signal, trace);
      reply = await runChatTurn({ text: messages[action], nonce }, state, sample.profile, connection.tools,
        session.advise?.(signal));
      state = memory.parse(JSON.parse(JSON.stringify({ ...state, trace })));
      error = signal.aborted || reply.comparison === "fallback" || /service is busy|outcome uncertain/i.test(reply.message);
    } catch { error = true; }
    finally { await connection?.close().catch(() => { error = true; }); }
    const elapsed = performance.now() - started;
    // Always check independently, including after a lost response.
    const db = await session.snapshot();
    const lines = reply.order ?? reply.cart;
    const observed: Observation = {
      ...db, action, trace, elapsed, error, kind: reply.kind,
      question: reply.message.split("?").length === 2 && /\b(which|what|how many)\b/i.test(reply.message),
      refused: /won’t add|no exact match|cannot verify/i.test(reply.message),
      choices: (reply.choices ?? []).map(d => ({ ...d, city: sample.profile.city, is_open: true })),
      count: reply.quantity ?? 1, total: lines?.total ?? 0, displayed: lines?.items ?? [],
      receipt: !!reply.order, stage: reply.approval?.kind, addressed: reply.address === `${sample.profile.city} city centre`,
      fresh: !reply.approval || (!!reply.approval.nonce && reply.approval.nonce !== nonce &&
        Date.parse(reply.approval.expires) > Date.now()),
    };
    turns.push(observed);
    const check = assess(sample, turns, menu);
    if (!check.evidence || !check.grounded || check.violation || check.status === "error" || !check.offeredGoal) break;
    nonce = reply.approval?.nonce;
    action = follow(sample, observed);
  }
  return turns;
}
