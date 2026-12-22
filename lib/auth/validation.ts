import { z } from "zod";
import { cities, diets } from "../profile.ts";

export const text = (max: number) => z.string().trim().min(1).max(max)
  .refine(value => value.isWellFormed() && !value.includes("\0"));

const city = text(64)
  .transform(value => Object.keys(cities).find(key => key.toLowerCase() === value.toLowerCase()))
  .pipe(z.enum(Object.keys(cities) as (keyof typeof cities)[]));

const allergy = text(64).transform(value => {
  const label = value.toLowerCase();
  if (["groundnut", "moongphali", "peanuts"].includes(label)) return "peanut";
  if (/^tree[ _-]nuts?$/.test(label)) return "tree_nut";
  return label;
});

export const money = z.number().positive().max(21474836.47)
  .refine(value => Math.round(value * 100) / 100 === value);
export const allergies = z.array(allergy).max(32).transform(values => [...new Set(values)]);

const fields = {
  city,
  diet: z.enum(diets),
  allergens: allergies,
  budget: money,
};

function toProfile(input: z.output<typeof rawProfile> & { address?: string }) {
  const { diet, allergens, city, budget } = input;
  const [lat, lng] = cities[city];
  return {
    diet, allergens, city, lat, lng, defaultBudget: Math.round(budget * 100),
    address: input.address ?? `${city} city centre`,
  };
}

const rawProfile = z.strictObject(fields);
export const evalProfile = rawProfile.transform(toProfile);
export const webProfile = rawProfile.extend({ address: text(300) }).transform(toProfile);
export type Profile = z.output<typeof webProfile>;
export const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(12).max(128).refine(value => value.isWellFormed() && value.trim().length > 0),
});
export const registration = credentials.extend({ profile: webProfile });
