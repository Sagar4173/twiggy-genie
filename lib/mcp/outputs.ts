import { z } from "zod";
import { inputs } from "../commerce/input.ts";
import { money } from "../auth/validation.ts";

const count = z.int().nonnegative();
const rating = z.number().min(0).max(5);
const restaurant_id = inputs.get_menu.shape.restaurant_id;
const dish_id = inputs.get_menu.shape.dish_id.unwrap();
const dish = z.strictObject({
  dish_id, name: z.string(), price: money, veg_type: z.enum(["veg", "egg", "nonveg"]),
  jain_friendly: z.boolean(), allergens: z.array(z.string()), spice_level: count.max(5),
  rating, prep_minutes: count, eta_minutes: count, over_default_budget: z.boolean(),
});
const restaurant = z.strictObject({
  restaurant_id, name: z.string(), city: z.string(), cuisine: z.string(), rating,
  price_band: z.int().min(1).max(4), is_open: z.boolean(), open_hours: z.string(), dishes: z.array(dish),
});
const items = z.array(z.strictObject({
  dish_id, name: z.string(), quantity: z.int().min(1).max(99), price: money, subtotal: money,
}));
const cart = z.strictObject({
  version: count, restaurant_id: restaurant_id.nullable(), items, total: z.number().nonnegative(),
  constraints: z.strictObject({
    diet: inputs.preview_order.shape.diet, max_total: money.optional(),
    max_eta_minutes: z.int().positive().optional(), exclude_allergens: z.array(z.string()).optional(),
  }),
  eta_minutes: count, blocked_reason: z.string().nullable(), over_default_budget: z.boolean(),
  requires_additional_confirmation: z.boolean(),
});
const status = z.enum(["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]);
const receipt = z.strictObject({
  order_id: z.uuid(), restaurant_id, total: money, items, status, can_cancel: z.boolean(),
  eta_minutes: count.nullable(), timeline: z.array(z.strictObject({ status, at: z.iso.datetime() })),
});

export const outputs = {
  search_restaurants: z.strictObject({ restaurants: z.array(restaurant), count, notice: z.string() }),
  get_menu: restaurant.extend({ notice: z.string() }),
  add_to_cart: cart,
  view_cart: cart,
  preview_order: cart.extend({
    confirmation_id: z.uuid(), expires_at: z.iso.datetime(), status: z.literal("CONFIRMATION_REQUIRED"),
  }),
  place_order: z.union([receipt, z.strictObject({
    status: z.literal("ADDITIONAL_CONFIRMATION_REQUIRED"), total: money,
    additional_confirmation_id: z.uuid(), expires_at: z.iso.datetime(),
  })]),
  track_order: receipt,
  cancel_order: receipt,
} satisfies Record<keyof typeof inputs, z.ZodType>;
