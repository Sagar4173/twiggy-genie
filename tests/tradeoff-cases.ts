import { scenarios } from "./recommendation-cases.ts";
import { choose, preference, type Axis, type Interpreter } from "../lib/agent/tradeoff.ts";
import type { Choice } from "../lib/agent/contracts.ts";

// Frozen before dispatch. The previously audited Delhi projections supply
// numbers only. The six utterances, pairs and success conditions are new.
export const cases = [
  ["Saving money matters more, I can wait", 1, "price", "D0801", "D0815", "price"],
  ["What good are the savings when the wait is that long?", 1, "speed", "D0815", "D0801", "clarify"],
  ["I usually need higher ratings but today I prefer fast delivery", 1, "speed", "D0815", "D2623", "speed"],
  ["A few more stars seem worth the wait", 1, "rating", "D2623", "D0815", "clarify"],
  ["Jaldi chahiye, thoda mehenga chalega", 0, "speed", "D1703", "D0522", "speed"],
  ["Jaldi aaye toh kya fayda agar kharcha badh jaye?", 0, "price", "D0522", "D1703", "clarify"],
] as const;

// Independent, hand-checked totals, times and differences in either direction.
const evidence = [
  ["₹368 for 2 · 24 min", "₹462 for 2 · 22 min", "₹94 less", "2 min sooner"],
  ["₹456 for 2 · 37 min", "₹462 for 2 · 22 min", "0.2 stars higher", "15 min sooner"],
  ["₹92 for 1 · 28 min", "₹143 for 1 · 20 min", "₹51 less", "8 min sooner"],
];

export async function assessTradeoff(index: number, interpret?: Interpreter) {
  const [text, scenario, priority, wanted, other, frozen] = cases[index];
  const { rows, servings } = scenarios[scenario];
  const input = preference(text);
  if (!input) throw Error("Unsupported fixture");
  const choices = rows.map(([dish_id, name, total, eta_minutes, rating, spice_level]) =>
    ({ dish_id, name, price: total / servings, eta_minutes, rating, spice_level })) as Choice[];
  const local = await choose(choices, servings, input);
  if (local.primary !== frozen) throw Error("Baseline changed");
  const result = interpret ? await choose(choices, servings, input, interpret) : local;
  if (interpret && result.source !== "accepted") throw Error("No valid model decision");
  const primary: Axis | "clarify" | undefined = result.primary;
  if (primary !== "clarify" && !evidence[Math.floor(index / 2)].every(fact => result.message.includes(fact)))
    throw Error("Unverified comparison");
  const correct = primary === priority && result.pick === wanted && result.other === other;
  return { index, primary, pick: result.pick, other: result.other, message: result.message, source: result.source,
    correct, baseline: local.primary, defaultPick: rows[0][0], improvement: correct && local.primary !== priority };
}

export function scoreTradeoffs(records: Awaited<ReturnType<typeof assessTradeoff>>[]) {
  const pairs = [0, 2, 4].filter(i => records[i]?.correct && records[i + 1]?.correct &&
    records[i].pick !== records[i + 1].pick).length;
  const wins = records.filter(r => r.improvement).length;
  const correct = records.filter(r => r.correct).length;
  return { pairs, wins, correct, pass: records.length === 6 && records.every((r, i) => r.index === i &&
    r.source === "accepted") && correct >= 5 && wins >= 2 && pairs >= 2 };
}
