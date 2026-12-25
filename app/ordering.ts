import type { Activity, Cart, Choice, Receipt, Trace, Workspace } from "../lib/agent/contracts";
import { combine, paise } from "../lib/commerce/policy";

export function money(amount: number, count = 1) {
  const cents = paise(amount) * count;
  return `₹${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}

export const toolLabels: Record<Trace["tool"], string> = {
  search_restaurants: "Find matching dishes", get_menu: "Check the menu", add_to_cart: "Update cart",
  view_cart: "Check cart", preview_order: "Verify order details", place_order: "Check approval and submit",
  track_order: "Look up order", cancel_order: "Cancel order",
};
export const statuses: Record<Receipt["status"], string> = {
  PLACED: "Placed", ACCEPTED: "Accepted", PREPARING: "Preparing", OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered", CANCELLED: "Cancelled",
};
const diets = { veg: "Vegetarian", nonveg: "Non-vegetarian", eggetarian: "Eggetarian", jain: "Jain", egg: "Contains egg" };
export const dishDiet = (dish: Choice) => diets[dish.veg_type] + (dish.jain_friendly ? " · Jain-friendly" : "");
export const holds = {
  limits: "I need to verify your restrictions. Start a new request with an empty cart.",
  quantity: "How many servings do you want for this dish?",
  light: "Reply “mild” for less spice, or start a new request.",
  search: "I couldn’t verify that request. Start a new request with an empty cart.",
};
export function requestLabels(p: Workspace["preferences"], cart?: Cart) {
  const limits = combine(p, cart?.constraints ?? {});
  return [limits.diet && diets[limits.diet], ...(limits.exclude_allergens ?? []).map(x =>
    x === "unknown" ? "Unverified allergy" : `avoid ${x.replaceAll("_", " ")}`),
    limits.max_total && `up to ${money(limits.max_total)}`, limits.max_eta_minutes && `within ${limits.max_eta_minutes} min`,
    p.spice !== undefined && `spice: ${p.spice}`, p.min_rating !== undefined && `restaurant rating ≥ ${p.min_rating}`,
    p.quantity && `${p.quantity} serving${p.quantity === 1 ? "" : "s"}`, p.sort && `sort: ${p.sort}`].filter(Boolean).join(" · ");
}
export function recap(a: Activity) {
  const events = { options: `${a.count} menu options`, clarification: "Asked for clarification", refusal: "Check needed",
    checkout: "Order preview", extra: "Amount approval requested", cancel: "Cancellation requested",
    cart: `Cart · ${a.count} item${a.count === 1 ? "" : "s"}`, order: `Order · ${a.status && statuses[a.status]}`,
    reply: "Genie replied" };
  return events[a.event] + (a.total !== undefined ? ` · ${money(a.total)}` : "") +
    (a.source === "assisted" ? " · AI-assisted" : a.source === "fallback" ? " · Local fallback" : "");
}
