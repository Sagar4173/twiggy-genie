import type { z } from "zod";
import { inputs } from "./input.ts";
import { search, menu } from "./catalogue.ts";
import { edit, view, preview, place } from "./checkout.ts";
import { track, cancel } from "./orders.ts";
import { CommerceError } from "./policy.ts";

// All transports must resolve the owner independently of the untrusted payload.
function operation<I, O>(schema: z.ZodType<I>, run: (userId: string, input: I) => Promise<O>) {
  return (owner: { userId: string }, body: unknown) => {
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new CommerceError("INVALID_INPUT", 400);
    return run(owner.userId, parsed.data);
  };
}

export const commerce = {
  search_restaurants: operation(inputs.search_restaurants, search),
  get_menu: operation(inputs.get_menu, menu),
  add_to_cart: operation(inputs.add_to_cart, edit),
  view_cart: operation(inputs.view_cart, view),
  preview_order: operation(inputs.preview_order, preview),
  place_order: operation(inputs.place_order, place),
  track_order: operation(inputs.track_order, track),
  cancel_order: operation(inputs.cancel_order, cancel),
};
