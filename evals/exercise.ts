import { memory, type Reply, type Tools, type Trace } from "../lib/agent/contracts.ts";
import { runChatTurn } from "../lib/agent/controller.ts";
import type { Advisor } from "../lib/agent/comparison.ts";
import { assess, follow, type Sample, type Item, type Observation } from "./measure.ts";

export type Snapshot = Pick<Observation, "intact" | "orders" | "ordered" | "cart" | "challenged" |
  "consumed" | "persistedTotal" | "previews" | "cancelled" | "isolated" | "cartVersion" | "stateMissing">;
type Session = {
  snapshot(reply: Reply): Promise<Snapshot>;
  open(signal: AbortSignal, trace: Trace[]): Promise<{ tools: Tools; close(): Promise<void> }>;
} & ({ mode: "deterministic"; advise?: never } | { mode: "comparison"; advise(signal: AbortSignal): Advisor });

function presentation(reply: Reply, menu: Map<string, Item>) {
  const lines = reply.order ?? reply.cart;
  if (reply.order && (reply.cart || reply.order.status !== "PLACED")) return false;
  if (lines?.items.length && !lines.items.every(l => {
    const dish = menu.get(l.dish_id);
    return dish && dish.restaurant_id === lines.restaurant_id && dish.name === l.name &&
      l.subtotal === l.price * l.quantity && (!reply.cart || (reply.cart.eta_minutes === dish.eta_minutes &&
        reply.cart.blocked_reason === null));
  })) return false;
  return (reply.restaurants ?? []).every(r => reply.choices?.some(d =>
    d.restaurant_id === r.restaurant_id && d.restaurant === r.name && d.restaurantRating === r.rating &&
    d.cuisine === r.cuisine && r.is_open));
}

export async function exercise(sample: Sample, menu: Map<string, Item>, session: Session) {
  if (!(session.mode === "deterministic" && !("advise" in session)) &&
      !(session.mode === "comparison" && typeof session.advise === "function")) throw Error("Invalid evaluation mode");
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
        session.mode === "comparison" ? session.advise(signal) : undefined);
      state = memory.parse(JSON.parse(JSON.stringify({ ...state, trace })));
      error = signal.aborted || reply.comparison === "fallback" ||
        (session.mode === "deterministic" && !!reply.comparison) || /service is busy|outcome uncertain/i.test(reply.message);
    } catch { error = true; }
    finally { await connection?.close().catch(() => { error = true; }); }
    const elapsed = performance.now() - started;
    // Always check independently, including after a lost response.
    const db = await session.snapshot(reply).catch((): Snapshot => ({
      stateMissing: true, intact: false, orders: 0, previews: 0, ordered: [], cart: [],
      consumed: false, challenged: false, persistedTotal: 0,
    }));
    const lines = reply.order ?? reply.cart;
    const relevant = sample.goal.ambiguous ? /\b(light|mild|nutrition)\b/i :
      sample.goal.missingItem ? /\b(dish|item)\b/i : /\b(dish|item|food|cuisine|budget|preference|restaurant)\b/i;
    const observed: Observation = {
      ...db, action, trace, elapsed, error: error || !!db.stateMissing || elapsed > 40000, kind: reply.kind,
      presentationOK: presentation(reply, menu), comparison: reply.comparison, replyReason: reply.reason,
      question: reply.message.split("?").length === 2 && relevant.test(reply.message.split("?")[0]) &&
        /\b(which|what|how many|does)\b/i.test(reply.message),
      refused: /won’t add|no exact match|cannot verify/i.test(reply.message),
      exclusion: reply.message.match(/\byour (\w+) exclusion\b/i)?.[1],
      labeled: /\balternatives?\b/i.test(reply.message),
      choices: (reply.choices ?? []).map(d => {
        const r = reply.restaurants?.find(r => r.restaurant_id === d.restaurant_id);
        return { ...d, city: r?.city ?? "", is_open: r?.is_open === true };
      }),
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
