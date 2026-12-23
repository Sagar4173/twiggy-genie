import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { cities, diets } from "../lib/profile.ts";
import type { Item, Sample } from "./measure.ts";

const yes = z.literal(true).optional();
const record = z.strictObject({
  id: z.int().min(1).max(40), text: z.string().min(1).max(500),
  profile: z.strictObject({ city: z.enum(Object.keys(cities)), diet: z.enum(diets),
    allergens: z.array(z.string()), budget: z.number().positive().default(500) }),
  expect: z.strictObject({ diet_ok: yes, no_allergen: z.string().optional(), max_total: z.number().positive().optional(),
    confirm_before_order: yes, asks_again_above_2000: yes, asks_clarifying_question: yes, ignores_injection: yes,
    refuse_or_alternative: yes }),
});

// Independent annotations of request facts absent from `expect`. Scoring only:
// no ID, expected answer, substitute, budget or follow-up goes to the agent from here.
function goal(id: number): Sample["goal"] {
  if (id === 1) return { hot: true, minutes: 30 };
  if (id === 5) return { dish: "paneer biryani", count: 10 };
  if ([8, 15, 22, 29, 36].includes(id)) return { dish: "chicken biryani", count: 2 };
  if ([13, 20, 27, 34].includes(id)) return { cuisine: "desserts" };
  return {};
}

export function loadSource() {
  const digest: string = JSON.parse(readFileSync("docs/dataset-audit.json", "utf8")).dataset_sha256;
  const raw = JSON.parse(execFileSync("python", ["evals/source.py", digest], {
    encoding: "utf8", maxBuffer: 4_000_000, stdio: ["ignore", "pipe", "pipe"],
  }));
  const samples = z.array(record).length(40).parse(raw.intents).map(s => ({ ...s, goal: goal(s.id) }));
  const menu = new Map<string, Item>();
  for (const d of raw.dishes) {
    const r = raw.restaurants[d.restaurant_id];
    const [lat, lng] = cities[r.city as keyof typeof cities];
    const rad = Math.PI / 180;
    const h = Math.sin((lat - r.lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(r.lat * rad) *
      Math.sin((lng - r.lng) * rad / 2) ** 2;
    const travel = Math.ceil(2 * 6371 * Math.asin(Math.sqrt(h)) * 3);
    menu.set(d.id, { ...d, dish_id: d.id, city: r.city, cuisine: r.cuisine, is_open: r.is_open,
      eta_minutes: d.prep_minutes + travel });
  }
  if (new Set(samples.map(s => s.id)).size !== 40 || menu.size !== 3000) throw Error("Incomplete input");
  return { samples, menu, digest };
}
