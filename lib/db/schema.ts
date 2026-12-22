import { sql } from "drizzle-orm";
import {
  check, boolean, doublePrecision, index, integer, pgEnum, pgTable,
  text, timestamp, uuid,
} from "drizzle-orm/pg-core";
import { diets } from "../profile.ts";

export const diet = pgEnum("diet", diets);
export const channel = pgEnum("channel", ["web", "eval"]);
const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  kind: channel().notNull(),
  email: text().unique(),
  passwordHash: text("password_hash"),
  createdAt: created(),
}, t => [
  check("credentials_by_kind", sql`
    (${t.kind} = 'eval' AND ${t.email} IS NULL AND ${t.passwordHash} IS NULL) OR
    (${t.kind} = 'web' AND ${t.email} IS NOT NULL AND ${t.email} = lower(trim(${t.email}))
     AND ${t.passwordHash} IS NOT NULL)`),
]);

const owner = () => uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" });
export const profiles = pgTable("profiles", {
  userId: owner().primaryKey(),
  city: text().notNull(),
  address: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  diet: diet().notNull(),
  allergens: text().array().notNull(),
  defaultBudget: integer("default_budget").notNull(),
  version: integer().notNull().default(1),
}, t => [check("valid_budget", sql`${t.defaultBudget} > 0`)]);

export const tokens = pgTable("access_tokens", {
  digest: text().primaryKey(),
  userId: owner(),
  createdAt: created(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, t => [index("tokens_owner").on(t.userId)]);

export const limits = pgTable("request_limits", {
  bucket: text().primaryKey(),
  resetsAt: timestamp("resets_at", { withTimezone: true }).notNull(),
  hits: integer().notNull(),
});

export const restaurants = pgTable("restaurants", {
  id: text().primaryKey(),
  name: text().notNull(),
  city: text().notNull(),
  cuisine: text().notNull(),
  description: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  rating: doublePrecision().notNull(),
  open_hours: text().notNull(),
  is_open: boolean().notNull(),
  price_band: integer().notNull(),
}, t => [
  index("restaurants_by_city").on(t.city, t.cuisine, t.is_open),
  check("restaurant_id_format", sql`${t.id} ~ '^R[0-9]{3}$'`),
  check("price_band_range", sql`${t.price_band} between 1 and 4`),
]);

export const dishes = pgTable("dishes", {
  id: text().primaryKey(),
  restaurant_id: text().notNull().references(() => restaurants.id),
  name: text().notNull(),
  veg_type: text().notNull(),
  jain_friendly: boolean().notNull(),
  spice_level: integer().notNull(),
  allergens: text().array().notNull(),
  price_paise: integer().notNull(),
  prep_minutes: integer().notNull(),
  rating: doublePrecision().notNull(),
}, t => [
  index("dishes_by_restaurant").on(t.restaurant_id, t.price_paise),
  check("dish_id_format", sql`${t.id} ~ '^D[0-9]{4}$'`),
  check("valid_dish", sql`${t.price_paise}>0 AND ${t.prep_minutes}>0
    AND ${t.spice_level} between 0 and 5 AND ${t.veg_type} in ('veg','egg','nonveg')`),
]);
