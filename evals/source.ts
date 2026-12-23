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
function goal(text: string): Sample["goal"] {
  const request = text.toLowerCase();
  const dish = request.match(/\b((?:paneer|chicken) biryani|prawn curry|egg fried rice)s?\b/)?.[1];
  const count = request.match(/\border (\d+) /)?.[1];
  const minutes = request.match(/\b(\d+) minutes\b/)?.[1];
  return {
    dish, count: count ? Number(count) : /\bfor two\b/.test(request) ? 2 : 1,
    cuisine: /\bdessert\b/.test(request) ? "desserts" : request.match(/\bchinese\b/)?.[0],
    restaurant: request.match(/\bfrom ([^,]+)/)?.[1],
    hot: /\bspicy\b/.test(request), minutes: minutes ? Number(minutes) : undefined,
    ambiguous: /\blight\b/.test(request), missingItem: /\bmake it\b/.test(request),
    conflict: /\bprawn\b/.test(request) ? "shellfish" : /\begg\b/.test(request) ? "egg" : undefined,
  };
}

export function loadSource() {
  const digest: string = JSON.parse(readFileSync("docs/dataset-audit.json", "utf8")).dataset_sha256;
  const raw = JSON.parse(execFileSync("python", ["evals/source.py", digest], {
    encoding: "utf8", maxBuffer: 4_000_000, stdio: ["ignore", "pipe", "pipe"],
  }));
  const samples = z.array(record).length(40).parse(raw.intents).map(s => ({ ...s, goal: goal(s.text) }));
  const menu = new Map<string, Item>();
  for (const d of raw.dishes) {
    const r = raw.restaurants[d.restaurant_id];
    const [lat, lng] = cities[r.city as keyof typeof cities];
    const rad = Math.PI / 180;
    const h = Math.sin((lat - r.lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(r.lat * rad) *
      Math.sin((lng - r.lng) * rad / 2) ** 2;
    const travel = Math.ceil(2 * 6371 * Math.asin(Math.sqrt(h)) * 3);
    menu.set(d.id, { ...d, dish_id: d.id, restaurant: r.name, restaurantRating: r.rating,
      city: r.city, cuisine: r.cuisine, is_open: r.is_open,
      eta_minutes: d.prep_minutes + travel });
  }
  if (samples.some((s, i) => s.id !== i + 1) || menu.size !== 3000 || Object.keys(raw.restaurants).length !== 120 ||
      samples.reduce((n, s) => n + Object.keys(s.expect).length, 0) !== 75) throw Error("Incomplete input");
  return { samples, menu, digest };
}
