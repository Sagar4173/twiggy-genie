import { z } from "zod";
import { allergies, money, text } from "../auth/validation.ts";
import { diets } from "../profile.ts";

const dish_id = z.string().regex(/^D\d{4}$/);
const restaurant_id = z.string().regex(/^R\d{3}$/);
const quantity = z.int().min(1).max(99);
const expected_version = z.int().nonnegative().optional();
const limits = {
  diet: z.enum(diets).optional(),
  exclude_allergens: allergies.optional(),
  max_total: money.optional(),
  max_eta_minutes: z.int().positive().optional(),
};
export const constraints = z.strictObject(limits);
export type Limits = z.output<typeof constraints>;

const rating = z.number().min(0).max(5).optional();
const filters = {
  ...limits, query: text(100).optional(), cuisine: text(64).optional(),
  veg_type: z.enum(["veg", "egg", "nonveg"]).optional(),
  jain_friendly: z.boolean().optional(), spice_level: z.int().min(0).max(5).optional(),
  min_rating: rating, min_dish_rating: rating, max_price: money.optional(),
  max_price_band: z.int().min(1).max(4).optional(),
  open_at: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional(),
  dish_id: dish_id.optional(),
};
const edit = { ...limits, expected_version, dish_id };
const order = z.strictObject({ order_id: z.uuid() });
export const inputs = {
  search_restaurants: z.strictObject({ ...filters, limit: z.int().min(1).max(20).default(5),
    offset: z.int().min(0).max(20).default(0) }),
  get_menu: z.strictObject({ ...filters, restaurant_id }),
  view_cart: z.strictObject({}),
  add_to_cart: z.union([
    z.strictObject({ ...edit, operation: z.literal("add").default("add"), quantity: quantity.default(1) }),
    z.strictObject({ ...edit, operation: z.literal("set"), quantity }),
    z.strictObject({ ...edit, operation: z.literal("swap"), replacement_id: dish_id }),
    z.strictObject({ operation: z.literal("remove"), dish_id, expected_version }),
    z.strictObject({ operation: z.literal("clear"), expected_version }),
  ]),
  preview_order: z.strictObject({ ...limits, expected_version }),
  place_order: z.strictObject({
    confirmation_id: z.uuid(), confirmed: z.literal(true),
    additional: z.strictObject({ confirmation_id: z.uuid(), total: money }).optional(),
  }),
  track_order: order, cancel_order: order,
};
export type Input<K extends keyof typeof inputs> = z.output<(typeof inputs)[K]>;
