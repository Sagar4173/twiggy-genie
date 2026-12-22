import { allergyTags } from "../profile.ts";
import type { Input, Limits } from "./input.ts";

export class CommerceError extends Error {
  readonly status: number;
  constructor(code: string, status = 409) {
    super(code);
    this.status = status;
  }
}
export const paise = (rupees: number) => Math.round(rupees * 100);
export const needsExtra = (total: number, budget: number) => total > 200000 || total > budget;

export function totalPaise(lines: { price_paise: number; quantity: number }[]) {
  const total = lines.reduce((sum, line) => sum + line.price_paise * line.quantity, 0);
  if (!Number.isSafeInteger(total) || total < 0 || total > 2147483647) throw new CommerceError("TOTAL_OUT_OF_RANGE");
  return total;
}

const strictness = { nonveg: 0, eggetarian: 1, veg: 2, jain: 3 };
const minimum = (a?: number, b?: number) => a === undefined ? b : b === undefined ? a : Math.min(a, b);
export function combine(a: Limits, b: Limits): Limits {
  const diet = !a.diet || (b.diet && strictness[b.diet] > strictness[a.diet]) ? b.diet : a.diet;
  return {
    diet, exclude_allergens: [...new Set([...(a.exclude_allergens ?? []), ...(b.exclude_allergens ?? [])])],
    max_total: minimum(a.max_total, b.max_total), max_eta_minutes: minimum(a.max_eta_minutes, b.max_eta_minutes),
  };
}
export const known = (labels: string[]) => labels.every(x => allergyTags.includes(x));

type Food = { veg_type: string; jain_friendly: boolean; allergens: string[] };
export function compatible(food: Food, { diet = "nonveg", exclude_allergens: avoid = [] }: Limits) {
  if (avoid.length && (!known(avoid) || !known(food.allergens) ||
    food.allergens.some(x => avoid.includes(x)) || (avoid.includes("egg") && food.veg_type === "egg"))) return false;
  if (diet === "nonveg") return true;
  if (diet === "eggetarian") return food.veg_type === "veg" || food.veg_type === "egg";
  return food.veg_type === "veg" && !food.allergens.includes("egg") && (diet !== "jain" || food.jain_friendly);
}

export function availableAt(hours: string, time: string) {
  const range = /^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(hours);
  if (!range) return false;
  const [, start, end] = range;
  return start > end ? time >= start || time < end : time >= start && time < end;
}

type Point = { lat: number; lng: number };
export function eta(a: Point, b: Point, prep: number) {
  const rad = Math.PI / 180;
  const h = Math.sin((a.lat - b.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lng - b.lng) * rad / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
  return prep + Math.ceil(km * 60 / 20);
}

export function editLines(current: Map<string, number>, edit: Input<"add_to_cart">) {
  const lines = new Map(current);
  if (edit.operation === "clear") return new Map<string, number>();
  const id = edit.dish_id;
  const before = current.get(id) ?? 0;
  if (!before && edit.operation !== "add") throw new CommerceError("MISSING_LINE");
  if (edit.operation === "remove") lines.delete(id);
  else if (edit.operation === "swap") {
    if (lines.has(edit.replacement_id)) throw new CommerceError("DUPLICATE_TARGET");
    lines.delete(id);
    lines.set(edit.replacement_id, before);
  } else {
    const quantity = edit.operation === "set" ? edit.quantity : before + edit.quantity;
    if (quantity > 99) throw new CommerceError("QUANTITY_LIMIT");
    lines.set(id, quantity);
  }
  return lines;
}

export function requireEligible(reason: string | null, operation?: Input<"add_to_cart">["operation"]) {
  // Removing one of several conflicting lines cannot introduce a new item.
  if (reason && operation !== "remove") throw new CommerceError(reason);
}

export function progress(placed: Date, cancelled: Date | null, prep: number, minutes: number, now: Date) {
  const stages = [
    ["PLACED", 0], ["ACCEPTED", 15], ["PREPARING", 45],
    ["OUT_FOR_DELIVERY", prep * 60], ["DELIVERED", minutes * 60],
  ] as const;
  const timeline: { status: string; at: string }[] = [];
  for (const [status, seconds] of stages) {
    const at = new Date(+placed + seconds * 1000);
    if (at <= (cancelled ?? now) || seconds === 0) timeline.push({ status, at: at.toISOString() });
  }
  if (cancelled) timeline.push({ status: "CANCELLED", at: cancelled.toISOString() });
  const status = timeline.at(-1)!.status;
  return { status, timeline, can_cancel: status === "PLACED" || status === "ACCEPTED",
    eta_minutes: cancelled ? null : Math.max(0, Math.ceil(minutes - (+now - +placed) / 60000)) };
}
