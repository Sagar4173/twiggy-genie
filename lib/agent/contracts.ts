import { z } from "zod";
import { constraints, inputs, type Limits } from "../commerce/input.ts";
import { outputs } from "../mcp/outputs.ts";
import { text } from "../auth/validation.ts";

export type ToolName = keyof typeof outputs;
export type Result<K extends ToolName> = z.output<(typeof outputs)[K]>;
export type Cart = Result<"view_cart">;
export type Receipt = Result<"track_order">;
export type Choice = Result<"get_menu">["dishes"][number] & {
  restaurant_id: string; restaurant: string; cuisine: string; restaurantRating: number;
};
export type Tools = {
  call<K extends ToolName>(name: K, args: z.input<(typeof inputs)[K]>): Promise<Result<K>>;
  recover?<K extends "view_cart" | "track_order">(name: K, args: z.input<(typeof inputs)[K]>): Promise<Result<K>>;
  orderId?(confirmation?: string): Promise<string | undefined>;
  address?(confirmation: string): Promise<string>;
};
export type Profile = { city: string; diet: string; allergens: string[]; budget: number };
export const turn = z.strictObject({
  revision: z.uuid().nullable(), text: text(500), nonce: z.uuid().optional(),
  cartVersion: z.int().nonnegative().optional(), aiConsent: z.boolean().optional(),
}).refine(input => !input.aiConsent || (!input.nonce && /^help me choose:/i.test(input.text)));
export type Message = Omit<z.output<typeof turn>, "revision">;
const preferences = constraints.extend({
  spice: z.union([z.enum(["mild", "hot"]), z.int().min(0).max(5)]).optional(),
  quantity: z.int().min(1).max(99).optional(),
  query: z.string().max(80).optional(),
  restaurant: z.string().max(80).optional(),
  sort: z.enum(["price", "speed", "rating"]).optional(),
  min_rating: z.number().min(0).max(5).optional(),
});
export type Preferences = z.output<typeof preferences>;
export const planning = preferences.extend({
  intent: z.enum(["find", "clarify", "cart", "checkout", "track", "cancel", "edit"]),
});
export type Plan = z.output<typeof planning>;
// The broad schema above remains the contract for the closed extraction campaigns.
export const searchProposal = z.strictObject({
  intent: z.enum(["find", "clarify"]),
  query: text(80).optional(),
});

const approval = z.strictObject({
  nonce: z.uuid(), kind: z.enum(["checkout", "extra", "cancel"]), expires: z.iso.datetime(),
});
const pending = z.union([
  approval.extend({ kind: z.literal("cancel"), order: z.uuid() }),
  approval.extend({ kind: z.enum(["checkout", "extra"]), confirmation: z.uuid(),
    additional: z.uuid().optional(), cart: outputs.view_cart }),
]);
export const traceEntry = z.strictObject({
  tool: z.enum(Object.keys(outputs) as ToolName[]), ms: z.int().nonnegative(), ok: z.boolean(),
});
export type Trace = z.output<typeof traceEntry>;
const activity = z.strictObject({
  event: z.enum(["checkout", "extra", "cancel", "options", "clarification", "refusal", "cart", "order", "reply"]),
  source: z.enum(["local", "fallback", "assisted"]),
  count: z.int().nonnegative().optional(), total: z.number().nonnegative().optional(),
  status: outputs.track_order.shape.status.optional(),
});
export type Activity = z.output<typeof activity>;
export const memory = z.strictObject({
  activity: z.array(activity).max(8).optional(),
  preferences: preferences.default({}),
  unresolved: z.enum(["limits", "quantity", "search", "light"]).optional(),
  choices: z.array(inputs.get_menu.shape.dish_id.unwrap()).max(8).default([]),
  pending: pending.optional(), trace: z.array(traceEntry).max(8).default([]),
});
export type State = z.output<typeof memory>;
export type Workspace = {
  activity: Activity[]; preferences: Omit<Preferences, "query" | "restaurant">;
  hold?: State["unresolved"]; canRefresh: boolean; needsReview: boolean;
};
export const replyReasons = ["limits", "quantity", "search", "light", "conflicting-limits", "unsafe-request",
  "unknown-allergy", "allergy-conflict", "diet-conflict", "unknown-dish", "restaurant-unavailable",
  "dish-unavailable", "dessert-unavailable", "no-eligible-match", "missing-item", "preference", "service-error"] as const;
export type Reply = {
  message: string; approval?: z.output<typeof approval>; address?: string;
  kind?: "matches" | "alternatives" | "refusal" | "clarification";
  reason?: typeof replyReasons[number];
  comparison?: "accepted" | "fallback";
  cart?: Cart; order?: Receipt; choices?: Choice[]; quantity?: number;
  uncertain?: boolean;
  restaurants?: Omit<Result<"get_menu">, "notice" | "dishes">[];
};
export type Event = { progress: string } | { error: string } | {
  reply: Reply; revision: string; trace: Trace[]; source: string; limits: Limits;
  workspace?: Workspace;
  usage?: { prompt_tokens: number; completion_tokens: number; cost?: number };
};
