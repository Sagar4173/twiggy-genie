import { and, eq, isNull, sql } from "drizzle-orm";
import { database } from "../db/client.ts";
import { orderItems, orders } from "../db/schema.ts";
import type { Input } from "./input.ts";
import { CommerceError, progress } from "./policy.ts";

type Order = typeof orders.$inferSelect;
type Line = Omit<typeof orderItems.$inferSelect, "orderId">;
export function receipt(order: Order, lines: Line[], now: Date) {
  return {
    order_id: order.id, restaurant_id: order.restaurantId, total: order.total / 100,
    items: lines.map(line => ({ dish_id: line.dishId, name: line.name, quantity: line.quantity,
      price: line.price / 100, subtotal: line.price * line.quantity / 100 })),
    ...progress(order.placedAt, order.cancelledAt, order.prep, order.eta, now),
  };
}

export async function track(userId: string, { order_id }: Input<"track_order">) {
  const rows = await database().select({ order: orders, line: orderItems,
    now: sql<Date>`statement_timestamp()`.mapWith(orders.placedAt) })
    .from(orders).innerJoin(orderItems, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.id, order_id), eq(orders.userId, userId))).orderBy(orderItems.dishId);
  if (!rows.length) throw new CommerceError("ORDER_NOT_FOUND", 404);
  return receipt(rows[0].order, rows.map(r => r.line), rows[0].now);
}

export async function cancel(userId: string, { order_id }: Input<"cancel_order">) {
  const owned = and(eq(orders.id, order_id), eq(orders.userId, userId));
  return database().transaction(async tx => {
    const [order] = await tx.select().from(orders).where(owned).for("update");
    if (!order) throw new CommerceError("ORDER_NOT_FOUND", 404);
    // Check the cutoff after any wait for a concurrent cancellation.
    const [updated] = await tx.update(orders).set({ cancelledAt: sql`statement_timestamp()` })
      .where(and(owned, isNull(orders.cancelledAt), sql`statement_timestamp() < ${orders.placedAt} + interval '45 seconds'`))
      .returning();
    if (!updated) throw new CommerceError("CANNOT_CANCEL");
    const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(orderItems.dishId);
    return receipt(updated, lines, updated.cancelledAt!);
  });
}
