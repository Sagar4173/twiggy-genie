import { and, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { carts, dishes, profiles, restaurants } from "../db/schema.ts";
import { constraints, type Input, type Limits } from "./input.ts";
import { availableAt, combine, CommerceError, compatible, eta, known, paise } from "./policy.ts";

export type Transaction = Parameters<Parameters<ReturnType<typeof database>["transaction"]>[0]>[0];
export type Profile = typeof profiles.$inferSelect;
type Filters = Input<"search_restaurants"> | Input<"get_menu">;

// Explicit projection: raw restaurant descriptions never enter commerce results.
const restaurant = {
  id: restaurants.id, name: restaurants.name, city: restaurants.city, cuisine: restaurants.cuisine,
  rating: restaurants.rating, price_band: restaurants.price_band, is_open: restaurants.is_open,
  open_hours: restaurants.open_hours, lat: restaurants.lat, lng: restaurants.lng,
};
type Restaurant = Omit<typeof restaurants.$inferSelect, "description">;
type Dish = typeof dishes.$inferSelect;

export function effective(profile: Profile, limits: Limits) {
  return combine(limits, { diet: profile.diet, exclude_allergens: profile.allergens });
}

export function blocked(profile: Profile, r: Restaurant, d: Dish, limits: Limits) {
  if (r.city !== profile.city) return "WRONG_CITY";
  if (!r.is_open) return "RESTAURANT_CLOSED";
  if (!known(limits.exclude_allergens ?? []) || (limits.exclude_allergens?.length && !known(d.allergens))) {
    return "ALLERGY_UNVERIFIED";
  }
  if (!compatible(d, limits)) return "FOOD_CONFLICT";
  if (limits.max_eta_minutes && eta(profile, r, d.prep_minutes) > limits.max_eta_minutes) return "ETA_LIMIT";
  return null;
}

export function lockedMenu(tx: Transaction, ids: string[]) {
  // Include row revisions to detect even a change followed by a restore before placement.
  return tx.select({ dish: getTableColumns(dishes), restaurant,
    dishRevision: sql<string>`"dishes".xmin::text`, restaurantRevision: sql<string>`"restaurants".xmin::text` })
    .from(dishes).innerJoin(restaurants, eq(dishes.restaurant_id, restaurants.id))
    .where(inArray(dishes.id, ids)).orderBy(dishes.id).for("share");
}

function matches(r: Restaurant, d: Dish, filter: Filters, limits: Limits) {
  const query = filter.query?.toLowerCase();
  return (!query || [r.name, r.cuisine, r.id, d.name, d.id].some(s => s.toLowerCase().includes(query))) &&
    (!filter.cuisine || r.cuisine.toLowerCase() === filter.cuisine.toLowerCase()) &&
    (!filter.open_at || availableAt(r.open_hours, filter.open_at)) &&
    (!filter.max_price_band || r.price_band <= filter.max_price_band) &&
    (!filter.veg_type || d.veg_type === filter.veg_type) &&
    (filter.jain_friendly === undefined || d.jain_friendly === filter.jain_friendly) &&
    (filter.spice_level === undefined || d.spice_level === filter.spice_level) &&
    r.rating >= (filter.min_rating ?? 0) && d.rating >= (filter.min_dish_rating ?? 0) &&
    (!filter.max_price || d.price_paise <= paise(filter.max_price)) &&
    (!limits.max_total || d.price_paise <= paise(limits.max_total));
}

function dishResult(profile: Profile, r: Restaurant, d: Dish) {
  return { dish_id: d.id, name: d.name, price: d.price_paise / 100, veg_type: d.veg_type,
    jain_friendly: d.jain_friendly, allergens: d.allergens, spice_level: d.spice_level,
    rating: d.rating, prep_minutes: d.prep_minutes, eta_minutes: eta(profile, r, d.prep_minutes),
    over_default_budget: d.price_paise > profile.defaultBudget };
}
function menuResult(r: Restaurant) {
  return { restaurant_id: r.id, name: r.name, city: r.city, cuisine: r.cuisine, rating: r.rating,
    price_band: r.price_band, is_open: r.is_open, open_hours: r.open_hours,
    dishes: [] as ReturnType<typeof dishResult>[] };
}

async function discover(userId: string, input: Filters) {
  const db = database();
  const [owner] = await db.select({ profile: profiles, limits: carts.limits }).from(profiles)
    .leftJoin(carts, eq(profiles.userId, carts.userId)).where(eq(profiles.userId, userId));
  if (!owner) throw new CommerceError("PROFILE_REQUIRED", 401);
  const { profile } = owner;
  const limits = effective(profile, combine(constraints.parse(owner.limits ?? {}), input));
  const id = "restaurant_id" in input ? input.restaurant_id : undefined;
  const rows = await db.select({ restaurant, dish: dishes }).from(restaurants)
    .leftJoin(dishes, and(eq(dishes.restaurant_id, restaurants.id), input.dish_id ? eq(dishes.id, input.dish_id) : undefined))
    .where(and(eq(restaurants.city, profile.city), id ? eq(restaurants.id, id) : eq(restaurants.is_open, true)))
    .orderBy(restaurants.id, dishes.id);
  const menus = new Map<string, ReturnType<typeof menuResult>>();
  for (const { restaurant: r, dish } of rows) {
    const menu = menus.get(r.id) ?? menuResult(r);
    if (dish && !blocked(profile, r, dish, limits) && matches(r, dish, input, limits)) {
      menu.dishes.push(dishResult(profile, r, dish));
    }
    if (id || menu.dishes.length) menus.set(r.id, menu);
  }
  const notice = known(limits.exclude_allergens ?? [])
    ? "Only listed allergens checked. Catalogue coverage is incomplete."
    : "ALLERGY_UNVERIFIED";
  return { menus: [...menus.values()], notice };
}

export async function search(userId: string, input: Input<"search_restaurants">) {
  const { menus, notice } = await discover(userId, input);
  const fastest = (m: typeof menus[number]) => Math.min(...m.dishes.map(d => d.eta_minutes));
  menus.sort((a, b) => b.rating - a.rating || fastest(a) - fastest(b) || a.restaurant_id.localeCompare(b.restaurant_id));
  return { restaurants: menus.slice(input.offset, input.offset + input.limit), count: menus.length, notice };
}

export async function menu(userId: string, input: Input<"get_menu">) {
  const { menus, notice } = await discover(userId, input);
  if (!menus.length) throw new CommerceError("RESTAURANT_NOT_FOUND", 404);
  return { ...menus[0], notice };
}
