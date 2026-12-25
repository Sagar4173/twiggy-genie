import type { Activity, Reply, State, Workspace } from "./contracts.ts";

// Only typed facts survive a reload. Never persist raw turns, addresses, or approvals as history.
export function recordActivity(state: State, reply: Reply, source: string) {
  const lines = reply.order ?? reply.cart;
  const entry: Activity = {
    event: reply.approval?.kind ?? (reply.uncertain || reply.reason === "service-error" ? "refusal" :
      reply.order ? "order" : reply.kind === "clarification" || reply.kind === "refusal" ? reply.kind :
      reply.choices?.length ? "options" : reply.cart ? "cart" : "reply"),
    source: source === "local" ? "local" : source === "unavailable" ? "fallback" : "assisted",
    count: reply.choices?.length || lines?.items.reduce((sum, item) => sum + item.quantity, 0),
    total: reply.choices?.length ? undefined : lines?.total, status: reply.order?.status,
  };
  state.activity = [...state.activity ?? [], entry].slice(-8);
}

export function project(state: State, interrupted = false): Workspace {
  const { diet, exclude_allergens, max_total, max_eta_minutes, spice, quantity, min_rating, sort } = state.preferences;
  const needsReview = interrupted || !!state.pending;
  return { preferences: { diet, exclude_allergens, max_total, max_eta_minutes, spice, quantity, min_rating, sort },
    activity: state.activity ?? [], hold: state.unresolved, needsReview,
    canRefresh: !needsReview && !state.unresolved && state.choices.length > 0 };
}
