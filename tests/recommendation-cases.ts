import { mkdirSync, writeFileSync } from "node:fs";
import type { comparisonAdapter } from "../lib/agent/inference.ts";

type Decision = Awaited<ReturnType<ReturnType<typeof comparisonAdapter>["suggest"]>>["decision"];
type Scenario = {
  text: string; preference: string; servings: number; cap: number; allergy: string;
  eligiblePicks: number[];
  rows: [id: string, name: string, total: number, minutes: number, rating: number, spice: number][];
};

// Independent ZIP projection in deterministic order. No expected decisions go to the advisor.
export const scenarios: Scenario[] = [
  {
    text: "veg street food under 180 within 45 minutes safar mein",
    preference: "safar mein", servings: 1, cap: 180, allergy: "soy",
    eligiblePicks: [3, 6], // Handheld travel snacks; packaging is unknown.
    rows: [
      ["D0522", "Pav Bhaji (Regular)", 92, 28, 4.9, 2],
      ["D1703", "Pani Puri", 143, 20, 4.9, 2],
      ["D0505", "Vada Pav", 92, 28, 4.8, 4],
      ["D2307", "Pani Puri (Special)", 92, 40, 4.8, 2],
      ["D0525", "Bhel Puri (Special)", 92, 28, 4.7, 3],
      ["D0517", "Dabeli (Regular)", 115, 28, 4.7, 1],
    ],
  },
  {
    text: "two North Indian under 500 within 45 minutes easy to share",
    preference: "easy to share", servings: 2, cap: 500, allergy: "peanut",
    eligiblePicks: [2, 3, 5], // Divisible combo or shared dal; faster than rice, rating >=4.5.
    rows: [
      ["D2623", "Jeera Rice (Large)", 456, 37, 4.8, 0],
      ["D0815", "Aloo Paratha (Combo)", 462, 22, 4.6, 2],
      ["D0801", "Dal Makhani", 368, 24, 4.6, 0],
      ["D0805", "Jeera Rice", 462, 27, 4.6, 1],
      ["D0817", "Dal Makhani (Large)", 368, 27, 4.5, 1],
      ["D0807", "Dal Makhani", 368, 30, 4.2, 2],
    ],
  },
];

export function useful(s: Scenario, d: Decision) {
  const a = s.rows[d.pick - 1], b = s.rows[d.compare - 1];
  return !!a && !!b && s.eligiblePicks.includes(d.pick) &&
    (d.reason === "cheaper" ? a[2] < b[2] : d.reason === "faster" ? a[3] < b[3] : a[4] > b[4]);
}

export function reserve(dir: string, digest: string) {
  mkdirSync(dir);
  const write = (name: string, data: object) => writeFileSync(`${dir}/${name}.json`,
    JSON.stringify({ at: new Date().toISOString(), ...data }), { flag: "wx" });
  write("reservation", { digest, model: "openai/gpt-oss-120b", ceiling: 2, scenarios });
  let used = 0;
  return (index: number) => {
    if (index !== used || used >= 2) throw Error("Attempt refused");
    write(`attempt-${++used}`, { index });
  };
}
