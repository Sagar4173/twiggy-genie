import { z } from "zod";
import { paise } from "../commerce/policy.ts";
import type { Choice, Reply } from "./contracts.ts";

export const recommendation = z.strictObject({
  pick: z.int().min(1).max(6), compare: z.int().min(1).max(6),
  reason: z.enum(["cheaper", "faster", "higher_rated"]),
});

type Option = { slot: number; name: string; total: number; minutes: number; rating: number; spice: number };
export type Advisor = (request: { preference: string; servings: number; options: Option[] }) => Promise<unknown>;

export async function compare(list: Choice[], servings: number, preference: string, advise: Advisor):
Promise<Pick<Reply, "comparison"> & { explanation?: string }> {
  const options = list.map((d, i) => ({ slot: i + 1, name: d.name, total: paise(d.price) * servings / 100,
    minutes: d.eta_minutes, rating: d.rating, spice: d.spice_level }));
  try {
    const decision = recommendation.parse(await advise({ preference, servings, options: structuredClone(options) }));
    const a = options[decision.pick - 1], b = options[decision.compare - 1];
    if (a && b && a !== b) {
      // An occasion can favour a different food, but does not justify a worse
      // offer of the same dish on every supplied comparison dimension.
      if (options.some(o => o.name === a.name && o.spice === a.spice && o.total <= a.total &&
        o.minutes <= a.minutes && o.rating >= a.rating &&
        (o.total < a.total || o.minutes < a.minutes || o.rating > a.rating))) return { comparison: "fallback" };
      const evidence = decision.reason === "faster" && a.minutes < b.minutes ? `ETA ${a.minutes} min vs ${b.minutes} min`
        : decision.reason === "cheaper" && a.total < b.total ? `₹${a.total} vs ₹${b.total} for ${servings}`
        : decision.reason === "higher_rated" && a.rating > b.rating ? `dish rating ${a.rating} vs ${b.rating}` : undefined;
      if (evidence) {
        const other = list[b.slot - 1];
        const [pick] = list.splice(a.slot - 1, 1);
        list.unshift(pick);
        return { comparison: "accepted",
          explanation: `I’d pick ${a.name} (${pick.dish_id}) over ${b.name} (${other.dish_id}): ${evidence}.` };
      }
    }
  } catch { /* Keep the verified local order on any invalid or unavailable response. */ }
  return { comparison: "fallback" };
}
