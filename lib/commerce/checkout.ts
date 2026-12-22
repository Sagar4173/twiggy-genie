import { createHash, randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { carts, cartItems, profiles, previews, orders, orderItems } from "../db/schema.ts";
import { blocked, effective, lockedMenu, type Transaction } from "./catalogue.ts";
import { constraints, type Input, type Limits } from "./input.ts";
import { combine, CommerceError, editLines, eta, needsExtra, paise, requireEligible, totalPaise } from "./policy.ts";
import { receipt } from "./orders.ts";

// The profile exists even before the first add. Always lock it first, including
// for empty carts. Profile edits take the same row lock via UPDATE.
async function load(tx: Transaction, userId: string, expected?: number) {
  const [profile] = await tx.select().from(profiles).where(eq(profiles.userId, userId)).for("update");
  if (!profile) throw new CommerceError("PROFILE_REQUIRED", 401);
  const rows = await tx.select({ cart: carts, item: cartItems }).from(carts)
    .leftJoin(cartItems, eq(carts.userId, cartItems.userId)).where(eq(carts.userId, userId));
  const version = rows[0]?.cart.version ?? 0;
  if (expected !== undefined && expected !== version) throw new CommerceError("STALE_CART");
  const lines = new Map<string, number>();
  for (const { item } of rows) if (item) lines.set(item.dishId, item.quantity);
  return { profile, version, lines, limits: constraints.parse(rows[0]?.cart.limits ?? {}) };
}
type Cart = Awaited<ReturnType<typeof load>>;

async function save(tx: Transaction, cart: Cart, replaceItems: boolean) {
  const { profile: { userId }, lines, limits } = cart;
  const version = ++cart.version;
  await tx.insert(carts).values({ userId, version, limits })
    .onConflictDoUpdate({ target: carts.userId, set: { version, limits } });
  if (replaceItems) {
    await tx.delete(cartItems).where(eq(cartItems.userId, userId));
    if (lines.size) await tx.insert(cartItems).values([...lines].map(([dishId, quantity]) => ({ userId, dishId, quantity })));
  }
}

async function quote(tx: Transaction, { profile, lines, limits }: Cart) {
  const rules = effective(profile, limits);
  const rows = lines.size ? await lockedMenu(tx, [...lines.keys()]) : [];
  if (rows.length !== lines.size) throw new CommerceError("DISH_NOT_FOUND", 404);
  const restaurant = rows[0]?.restaurant;
  let reason: string | null = null;
  const items = rows.map(({ dish, restaurant: r }) => {
    if (r.id !== restaurant.id) throw new CommerceError("SINGLE_RESTAURANT");
    reason ??= blocked(profile, r, dish, rules);
    return { dish_id: dish.id, name: dish.name, price_paise: dish.price_paise, quantity: lines.get(dish.id)! };
  });
  const total = totalPaise(items);
  if (rules.max_total && total > paise(rules.max_total)) reason ??= "BUDGET_EXCEEDED";
  const prep = rows.length ? Math.max(...rows.map(row => row.dish.prep_minutes)) : 0;
  const minutes = restaurant ? eta(profile, restaurant, prep) : 0;
  const fingerprint = createHash("sha256").update(JSON.stringify([
    rows.map(row => [row.dishRevision, row.restaurantRevision]), items, rules, minutes,
    profile.lat, profile.lng, profile.defaultBudget,
  ])).digest("hex");
  return { restaurantId: restaurant?.id, items, prep, minutes, total, fingerprint, reason };
}
type Quote = Awaited<ReturnType<typeof quote>>;

function summary(cart: Cart, q: Quote) {
  return {
    version: cart.version, constraints: cart.limits, restaurant_id: q.restaurantId ?? null,
    items: q.items.map(({ price_paise, ...line }) => ({ ...line, price: price_paise / 100,
      subtotal: line.quantity * price_paise / 100 })),
    total: q.total / 100, eta_minutes: q.minutes, blocked_reason: q.reason,
    over_default_budget: q.total > cart.profile.defaultBudget,
    requires_additional_confirmation: needsExtra(q.total, cart.profile.defaultBudget),
  };
}

export function view(userId: string) {
  return database().transaction(async tx => {
    const cart = await load(tx, userId);
    return summary(cart, await quote(tx, cart));
  });
}

// A newly declared restriction applies even if the proposed food is rejected.
// Commit only the stricter limits in that case. Database failures still roll back.
async function withLimits<T>(userId: string, expected: number | undefined, limits: Limits,
  action: (tx: Transaction, cart: Cart, restricted: boolean) => Promise<T>) {
  const result = await database().transaction(async tx => {
    const cart = await load(tx, userId, expected);
    const restricted = !!(limits.diet || limits.exclude_allergens?.length || limits.max_total || limits.max_eta_minutes);
    if (restricted) {
      const merged = constraints.safeParse(combine(cart.limits, limits));
      if (!merged.success) throw new CommerceError("TOO_MANY_ALLERGENS");
      cart.limits = merged.data;
    }
    try {
      return await action(tx, cart, restricted);
    } catch (error) {
      if (!(error instanceof CommerceError) || !restricted) throw error;
      await save(tx, cart, false);
      return error;
    }
  });
  if (result instanceof CommerceError) throw result;
  return result;
}

export function edit(userId: string, input: Input<"add_to_cart">) {
  const limits = input.operation === "clear" || input.operation === "remove" ? {} : input;
  return withLimits(userId, input.expected_version, limits, async (tx, cart) => {
    cart.lines = editLines(cart.lines, input);
    if (!cart.lines.size) cart.limits = {};
    const q = await quote(tx, cart);
    requireEligible(q.reason, input.operation);
    await save(tx, cart, true);
    return summary(cart, q);
  });
}

function requireValid(q: Quote) {
  if (!q.items.length) throw new CommerceError("EMPTY_CART");
  requireEligible(q.reason);
}

export function preview(userId: string, input: Input<"preview_order">) {
  return withLimits(userId, input.expected_version, input, async (tx, cart, restricted) => {
    const q = await quote(tx, cart);
    requireValid(q);
    if (restricted) await save(tx, cart, false);
    const [row] = await tx.insert(previews).values({
      userId, cartVersion: cart.version, profileVersion: cart.profile.version, address: cart.profile.address,
      total: q.total, fingerprint: q.fingerprint, expiresAt: sql`clock_timestamp() + interval '5 minutes'`,
    }).returning();
    return { ...summary(cart, q), confirmation_id: row.id, expires_at: row.expiresAt.toISOString(),
      status: "CONFIRMATION_REQUIRED" as const };
  });
}

export function place(userId: string, input: Input<"place_order">) {
  if (input.confirmed !== true) throw new CommerceError("CONFIRMATION_REQUIRED", 400);
  return database().transaction(async tx => {
    const cart = await load(tx, userId);
    const owned = and(eq(previews.userId, userId), eq(previews.id, input.confirmation_id));
    const [row] = await tx.select().from(previews).where(owned).for("update");
    if (!row) throw new CommerceError("CONFIRMATION_NOT_FOUND", 404);
    if (row.consumedAt) throw new CommerceError("CONFIRMATION_USED");
    if (row.cartVersion !== cart.version || row.profileVersion !== cart.profile.version ||
        row.address !== cart.profile.address) throw new CommerceError("STALE_CONFIRMATION");
    const q = await quote(tx, cart);
    requireValid(q);
    if (q.total !== row.total || q.fingerprint !== row.fingerprint) throw new CommerceError("STALE_CONFIRMATION");

    // Database clock at the actual update, after waiting for all relevant locks.
    const usable = and(owned, isNull(previews.consumedAt), sql`${previews.expiresAt} > clock_timestamp()`);
    const extra = needsExtra(q.total, cart.profile.defaultBudget);
    if (extra && !input.additional) {
      if (row.additionalId) throw new CommerceError("SECOND_APPROVAL_PENDING");
      const id = randomUUID();
      const [challenge] = await tx.update(previews).set({ additionalId: id }).where(usable).returning();
      if (!challenge) throw new CommerceError("CONFIRMATION_EXPIRED");
      return { status: "ADDITIONAL_CONFIRMATION_REQUIRED" as const, total: q.total / 100,
        additional_confirmation_id: id, expires_at: row.expiresAt.toISOString() };
    }
    if (extra !== !!input.additional || (input.additional && (row.additionalId !== input.additional.confirmation_id ||
      paise(input.additional.total) !== q.total))) throw new CommerceError("INVALID_SECOND_APPROVAL");
    const [used] = await tx.update(previews).set({ consumedAt: sql`clock_timestamp()` }).where(usable).returning();
    if (!used) throw new CommerceError("CONFIRMATION_EXPIRED");
    const [order] = await tx.insert(orders).values({
      userId, confirmationId: row.id, restaurantId: q.restaurantId, address: row.address,
      total: q.total, prep: q.prep, eta: q.minutes,
    }).returning();
    const lines = q.items.map(item => ({ orderId: order.id, dishId: item.dish_id,
      price: item.price_paise, quantity: item.quantity, name: item.name }));
    await tx.insert(orderItems).values(lines);
    cart.lines.clear();
    cart.limits = {};
    await save(tx, cart, true);
    return receipt(order, lines, order.placedAt);
  });
}
