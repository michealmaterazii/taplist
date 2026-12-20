import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from '@/db';
import { menuItems, orderItems, orders, shops, type Order, type OrderItem } from '@/db/schema';
import { normalisePhone } from './phone';
import { token } from './ids';
import { NEXT, type Status } from './status';

export const MAX_QTY = 50;

export const placeOrderInput = z.object({
  customerName: z.string().trim().min(2, 'Please write your name').max(60),
  customerPhone: z.string().trim().refine(p => normalisePhone(p) !== null, 'Please give a Cameroon phone number'),
  fulfilment: z.enum(['pickup', 'delivery']).default('pickup'),
  address: z.string().trim().max(200).default(''),
  note: z.string().trim().max(300).default(''),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(MAX_QTY) })).min(1, 'Your basket is empty').max(40),
}).refine(v => v.fulfilment === 'pickup' || v.address.length >= 3, { message: 'Where should we deliver?', path: ['address'] });

export type PlaceOrderInput = z.input<typeof placeOrderInput>;
export class OrderError extends Error { constructor(msg: string, public status = 400) { super(msg); } }

/**
 * A customer places an order from the shop link.
 * Prices always come from the database, never from the browser.
 */
export async function placeOrder(db: DB, shopId: string, raw: PlaceOrderInput) {
  const input = placeOrderInput.parse(raw);
  const shop = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!shop) throw new OrderError('Shop not found', 404);
  if (!shop.isOpen) throw new OrderError('This shop is closed right now', 409);
  if (input.fulfilment === 'delivery' && !shop.delivery) throw new OrderError('This shop only does pick-up', 409);

  // merge duplicate lines, then load the real items
  const qtyById = new Map<string, number>();
  for (const it of input.items) qtyById.set(it.id, Math.min(MAX_QTY, (qtyById.get(it.id) ?? 0) + it.qty));
  const found = await db.select().from(menuItems).where(and(eq(menuItems.shopId, shopId), inArray(menuItems.id, [...qtyById.keys()])));
  if (found.length !== qtyById.size) throw new OrderError('Something in your basket is no longer on the menu', 409);
  const off = found.find(m => !m.available);
  if (off) throw new OrderError(`${off.name} is finished for today`, 409);

  const lines = found.map(m => ({ menuItemId: m.id, name: m.name, unitPrice: m.price, qty: qtyById.get(m.id)! }));
  const total = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);

  return db.transaction(async tx => {
    // per-shop order numbers; the unique index makes a race fail loudly instead of duplicating
    const [{ n }] = await tx.select({ n: sql<number>`coalesce(max(${orders.number}), 0) + 1` }).from(orders).where(eq(orders.shopId, shopId));
    const [order] = await tx.insert(orders).values({
      shopId, number: Number(n), publicToken: token(18), total,
      customerName: input.customerName, customerPhone: normalisePhone(input.customerPhone)!,
      fulfilment: input.fulfilment, address: input.fulfilment === 'delivery' ? input.address : '', note: input.note,
    }).returning();
    await tx.insert(orderItems).values(lines.map(l => ({ ...l, orderId: order.id })));
    return { order, lines };
  });
}

/** The owner moves an order one step forward. Only legal moves are allowed. */
export async function advanceOrder(db: DB, shopId: string, orderId: string, opts: { readyInMinutes?: number; paidWith?: 'cash' | 'momo' } = {}) {
  const o = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.shopId, shopId)) });
  if (!o) throw new OrderError('Order not found', 404);
  const next = NEXT[o.status];
  if (!next) throw new OrderError('This order is already finished', 409);
  const now = new Date();
  const patch: Partial<Order> = { status: next };
  if (next === 'cooking') { patch.acceptedAt = now; patch.readyInMinutes = Math.max(1, Math.min(240, opts.readyInMinutes ?? 20)); }
  if (next === 'ready') patch.readyAt = now;
  if (next === 'done') {
    patch.doneAt = now;
    if (o.paymentStatus !== 'paid') { patch.paymentStatus = 'paid'; patch.paidWith = opts.paidWith ?? 'cash'; patch.paidAt = now; }
  }
  const [updated] = await db.update(orders).set(patch).where(and(eq(orders.id, orderId), eq(orders.status, o.status))).returning();
  if (!updated) throw new OrderError('Someone else just changed this order. Refresh and try again.', 409);
  return updated;
}

export async function cancelOrder(db: DB, shopId: string, orderId: string) {
  const [u] = await db.update(orders).set({ status: 'cancelled' })
    .where(and(eq(orders.id, orderId), eq(orders.shopId, shopId), inArray(orders.status, ['new', 'cooking', 'ready']))).returning();
  if (!u) throw new OrderError('This order can no longer be cancelled', 409);
  return u;
}

export type OrderWithItems = Order & { items: OrderItem[] };

export async function withItems(db: DB, list: Order[]): Promise<OrderWithItems[]> {
  if (!list.length) return [];
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map(o => o.id)));
  return list.map(o => ({ ...o, items: items.filter(i => i.orderId === o.id) }));
}

/** Everything the owner's Today screen needs, in one call. */
export async function today(db: DB, shopId: string, now = new Date()) {
  const start = startOfDayDouala(now);
  const lastWeekStart = new Date(start.getTime() - 7 * 864e5), lastWeekEnd = new Date(now.getTime() - 7 * 864e5);
  const active = await db.select().from(orders)
    .where(and(eq(orders.shopId, shopId), inArray(orders.status, ['new', 'cooking', 'ready'] as Status[])))
    .orderBy(orders.createdAt);
  const [paidToday] = await db.select({ sum: sql<number>`coalesce(sum(${orders.total}),0)`, n: sql<number>`count(*)` }).from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.paymentStatus, 'paid'), gte(orders.paidAt, start)));
  const [sameTimeLastWeek] = await db.select({ sum: sql<number>`coalesce(sum(${orders.total}),0)` }).from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.paymentStatus, 'paid'), gte(orders.paidAt, lastWeekStart), sql`${orders.paidAt} <= ${lastWeekEnd.toISOString()}`));
  const [countToday] = await db.select({ n: sql<number>`count(*)` }).from(orders)
    .where(and(eq(orders.shopId, shopId), gte(orders.createdAt, start)));
  return {
    paid: Number(paidToday.sum), paidCount: Number(paidToday.n), orderCount: Number(countToday.n),
    lastWeek: Number(sameTimeLastWeek.sum),
    active: await withItems(db, active),
  };
}

/** What the shop knows about a customer, from their past orders here. */
export async function customerMemory(db: DB, shopId: string, phone: string) {
  const past = await db.select().from(orders)
    .where(and(eq(orders.shopId, shopId), eq(orders.customerPhone, phone)))
    .orderBy(desc(orders.createdAt)).limit(50);
  const finished = past.filter(o => o.status === 'done');
  const ids = finished.map(o => o.id);
  let usual: string | null = null;
  if (ids.length) {
    const top = await db.select({ name: orderItems.name, q: sql<number>`sum(${orderItems.qty})` }).from(orderItems)
      .where(inArray(orderItems.orderId, ids)).groupBy(orderItems.name).orderBy(desc(sql`sum(${orderItems.qty})`)).limit(1);
    usual = top[0]?.name ?? null;
  }
  const momo = finished.filter(o => o.paidWith === 'momo').length;
  return {
    orders: past.length,
    spent: finished.reduce((s, o) => s + o.total, 0),
    usual,
    paysBy: finished.length ? (momo * 2 >= finished.length ? 'MoMo' : 'Cash') : null,
  };
}

/** Midnight in Buea (Africa/Douala is UTC+1, no daylight saving). */
export function startOfDayDouala(now: Date) {
  const local = new Date(now.getTime() + 3600e3);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - 3600e3);
}
