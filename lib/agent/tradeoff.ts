import { z } from "zod";
import { paise } from "../commerce/policy.ts";
import type { Choice } from "./contracts.ts";

const words = {
  price: "price cost money spend spending bill cheap cheaper cheapest save saves saving savings pay paying extra pricey expensive sasta sasti paise paisa bachana bachane mehenga mahenga kharcha",
  speed: "wait waiting speed time delivery sooner fast faster fastest quick quicker quickly arrives arrive early late delay delays slow slower long longer minutes jaldi der waqt intezaar hurry",
  rating: "rating ratings stars rated reviews",
  gentler: "gentler milder heat",
};
export type Axis = keyof typeof words;
const axes = Object.keys(words) as Axis[];
const labels = { price: "a lower total", speed: "a shorter wait", rating: "a higher dish rating", gentler: "less heat" };
const vocabulary = new Map(axes.flatMap(axis => words[axis].split(" ").map(word => [word, axis] as const)));
const connectors = new Set(("i me my we today usually used to care about can could would rather prefer want need like love mind fine " +
  "okay ok if for a an the little bit few more much less than it is worth just even acceptable matters matter most important " +
  "this be better higher lower give up trade sacrifice happy take gets here as that enough go am in something " +
  "but instead actually now still and or with over first priority comes biggest deal quite hardly barely seem seems " +
  "appealing sounds nice wins what good are when why should make sense difference between " +
  "thoda thodi chalega chalegi par bas lekin liye zyada jyada zaroori hai hain bhi se pe aur aaj aaye toh chahiye mujhe " +
  "ke achha accha theek kar sakta sakti hoon ho ka kya fayda agar badh jaye aa").split(" "));

export type Preference = { excerpt: string; axes: [Axis, Axis] };
export type Interpreter = (input: Preference) => Promise<unknown>;
export const interpretation = z.strictObject({ primary: z.enum(["price", "speed", "rating", "gentler", "clarify"]) });

// Admit the entire soft clause or none of it. Never strip unknown words to
// make a message eligible: they may be a restriction, a name or a command.
export function preference(text: string): Preference | undefined {
  const excerpt = text.trim().toLowerCase().replace(/^help me choose:\s*/, "").replace(/\s+/g, " ")
    .replace(/\bi['’]m\b/g, "i am").replace(/\bi['’]d\b/g, "i would")
    .replace(/\bdon['’]t mind waiting\b/g, "can wait");
  if (excerpt.length > 160 || !/^[a-z ,.!?]+$/.test(excerpt)) return;
  const tokens = excerpt.match(/[a-z]+/g) ?? [];
  const found = new Set<Axis>();
  for (const token of tokens) {
    const axis = vocabulary.get(token);
    if (axis) found.add(axis);
    else if (!connectors.has(token)) return;
  }
  const [first, second] = found;
  if (found.size === 2 && tokens.length <= 28) return { excerpt, axes: [first, second] };
}

// Contrast-aware baseline. Resolve a clear winner, or ask instead of
// pretending that the first keyword expresses the customer's priority.
export function localPriority({ excerpt, axes: [a, b] }: Preference): Axis | "clarify" {
  const clauses = excerpt.split(/\b(?:but|actually|instead|lekin|par|bas|however)\b|[,!.?]+/);
  let winner: Axis | undefined;
  for (const clause of clauses) {
    const mentions = new Set((clause.match(/[a-z]+/g) ?? []).map(w => vocabulary.get(w)).filter(Boolean));
    if (mentions.size === 2) {
      if (/\bcan wait\b.*\bif\b/.test(clause)) winner = [...mentions][1];
      else if (/\b(?:over|rather than)\b/.test(clause)) winner = [...mentions][0];
      else if (/\b(?:trade|sacrifice|give up)\b.*\bfor\b/.test(clause)) winner = [...mentions][1];
      continue;
    }
    const [axis] = mentions;
    if (!axis) continue;
    if (/\b(?:can wait|fine|okay|acceptable|chaleg[ai]|theek|happy to|can pay|give up|sacrifice)\b/.test(clause))
      winner = axis === a ? b : a;
    else if (/\b(?:matters more|most important|prefer|priority|first|wins|zaroori|chahiye|rather|need|in a hurry)\b/.test(clause))
      winner = axis;
  }
  return winner ?? "clarify";
}

// A single direct answer never needs inference or an invented second criterion.
export function priorityAnswer(text: string): Axis | undefined {
  const answer = text.trim().toLowerCase().replace(/^help me choose:\s*/, "").replace(/[.!]$/, "");
  if (/^(?:price|cost|a lower total)$/.test(answer)) return "price";
  if (/^(?:speed|delivery time|a shorter wait)$/.test(answer)) return "speed";
  if (/^(?:(?:dish )?rating|a higher dish rating)$/.test(answer)) return "rating";
  if (/^(?:gentler|less heat)$/.test(answer)) return "gentler";
}
export function prioritize(list: Choice[], count: number, axis: Axis) {
  const ordered = [...list].sort((l, r) => value(l, axis, count) - value(r, axis, count));
  return { ordered, message: `I put ${labels[axis]} first among your previous options.` };
}

function value(d: Choice, axis: Axis, count: number) {
  return { price: paise(d.price) * count, speed: d.eta_minutes, rating: -Math.round(d.rating * 10), gentler: d.spice_level }[axis];
}
function delta(axis: Axis, difference: number) {
  return { price: `₹${difference / 100} less`, speed: `${difference} min sooner`,
    rating: `${difference / 10} stars higher`, gentler: `${difference} levels milder` }[axis];
}
export async function choose(list: Choice[], count: number, input: Preference, interpret?: Interpreter) {
  const [a, b] = input.axes;
  function best(x: Axis, y: Axis) {
    return [...list].sort((l, r) => value(l, x, count) - value(r, x, count) ||
      value(l, y, count) - value(r, y, count))[0];
  }
  const left = best(a, b), right = best(b, a);
  let source: "local" | "accepted" | "fallback" = "local";
  if (!left || !right || left.dish_id === right.dish_id) {
    return { source, message: "There’s no trade-off on those two measures among these options. Choose a dish to continue." };
  }
  let primary = localPriority(input);
  if (interpret) {
    source = "fallback";
    try {
      const result = interpretation.parse(await interpret(structuredClone(input)));
      if (result.primary === "clarify" || (input.axes.includes(result.primary) &&
          (primary === "clarify" || primary === result.primary))) {
        source = "accepted";
        primary = result.primary;
      }
    } catch { /* The same local decision remains available on every failure. */ }
  }
  if (primary === "clarify") return { source, primary,
    message: `Which matters more: ${labels[a]} or ${labels[b]}?` };
  const [pick, other, secondary] = primary === a ? [left, right, b] as const : [right, left, a] as const;
  const describe = (d: Choice) => `${d.name} (${d.dish_id}) · ₹${value(d, "price", count) / 100} for ${count} · ${d.eta_minutes} min`;
  const advantage = (axis: Axis) => delta(axis, Math.abs(value(pick, axis, count) - value(other, axis, count)));
  return { source, primary, pick: pick.dish_id, other: other.dish_id,
    message: `For ${labels[primary]}, I’d choose ${describe(pick)}. That’s ${advantage(primary)}. ` +
      `The trade-off: ${describe(other)} is ${advantage(secondary)}.` };
}
