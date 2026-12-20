import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { DB } from '@/db';
import { shops } from '@/db/schema';
import { advanceOrder, cancelOrder, customerMemory, placeOrder, today, OrderError } from '@/lib/orders';
import { requestMomo, settlePending, SANDBOX_APPROVE_AFTER_MS } from '@/lib/payments';
import { freshDb, shopWithMenu } from './helpers';

let db: DB, ctx: Awaited<ReturnType<typeof shopWithMenu>>;
beforeEach(async () => { db = await freshDb(); ctx = await shopWithMenu(db); });

const order = (over: object = {}) => placeOrder(db, ctx.shop.id, {
  customerName: 'Tabe', customerPhone: '699 88 10 22', items: [{ id: ctx.eru.id, qty: 2 }, { id: ctx.soya.id, qty: 3 }], ...over,
});

describe('placing an order', () => {
  it('prices from the menu, not from the browser, and numbers orders per shop', async () => {
    const a = await order(); const b = await order();
    expect(a.order.total).toBe(2 * 2000 + 3 * 500);
    expect([a.order.number, b.order.number]).toEqual([1, 2]);
    expect(a.order.customerPhone).toBe('237699881022');
    expect(a.lines).toHaveLength(2);
  });
  it('merges the same dish added twice', async () => {
    const { lines, order: o } = await order({ items: [{ id: ctx.soya.id, qty: 1 }, { id: ctx.soya.id, qty: 2 }] });
    expect(lines).toEqual([expect.objectContaining({ name: 'Soya', qty: 3 })]);
    expect(o.total).toBe(1500);
  });
  it('refuses finished dishes, empty baskets, bad phones and closed shops', async () => {
    await expect(order({ items: [{ id: ctx.fish.id, qty: 1 }] })).rejects.toThrow('finished for today');
    await expect(order({ items: [] })).rejects.toThrow();
    await expect(order({ customerPhone: '12' })).rejects.toThrow();
    await db.update(shops).set({ isOpen: false }).where(eq(shops.id, ctx.shop.id));
    await expect(order()).rejects.toBeInstanceOf(OrderError);
  });
  it('needs an address for delivery', async () => {
    await expect(order({ fulfilment: 'delivery' })).rejects.toThrow();
    const { order: o } = await order({ fulfilment: 'delivery', address: 'Bonduma junction' });
    expect(o.address).toBe('Bonduma junction');
  });
});

describe('moving an order along', () => {
  it('goes new → cooking → ready → done, and done counts as paid', async () => {
    const { order: o } = await order();
    expect((await advanceOrder(db, ctx.shop.id, o.id, { readyInMinutes: 25 })).status).toBe('cooking');
    expect((await advanceOrder(db, ctx.shop.id, o.id)).status).toBe('ready');
    const done = await advanceOrder(db, ctx.shop.id, o.id, { paidWith: 'cash' });
    expect(done).toMatchObject({ status: 'done', paymentStatus: 'paid', paidWith: 'cash', readyInMinutes: 25 });
    await expect(advanceOrder(db, ctx.shop.id, o.id)).rejects.toThrow('already finished');
  });
  it('never lets one shop touch another shop\'s order', async () => {
    const { order: o } = await order();
    await expect(advanceOrder(db, '00000000-0000-0000-0000-000000000000', o.id)).rejects.toThrow('not found');
  });
  it('can cancel until it is collected', async () => {
    const { order: o } = await order();
    expect((await cancelOrder(db, ctx.shop.id, o.id)).status).toBe('cancelled');
    await expect(cancelOrder(db, ctx.shop.id, o.id)).rejects.toThrow();
  });
});

describe('Mobile Money (sandbox)', () => {
  it('requests, waits for approval, then records the payment', async () => {
    const { order: o } = await order();
    expect((await requestMomo(db, ctx.shop.id, o.id)).paymentStatus).toBe('requested');
    await settlePending(db, ctx.shop.id);
    expect((await db.query.orders.findFirst({ where: (t, { eq }) => eq(t.id, o.id) }))!.paymentStatus).toBe('requested');
    await settlePending(db, ctx.shop.id, undefined, Date.now() + SANDBOX_APPROVE_AFTER_MS + 1);
    const paid = (await db.query.orders.findFirst({ where: (t, { eq }) => eq(t.id, o.id) }))!;
    expect(paid).toMatchObject({ paymentStatus: 'paid', paidWith: 'momo' });
    await expect(requestMomo(db, ctx.shop.id, o.id)).rejects.toThrow('already paid');
  });
});

describe('the owner\'s numbers and customer memory', () => {
  it('adds up today and remembers regulars', async () => {
    for (let i = 0; i < 3; i++) {
      const { order: o } = await order();
      await advanceOrder(db, ctx.shop.id, o.id); await advanceOrder(db, ctx.shop.id, o.id); await advanceOrder(db, ctx.shop.id, o.id, { paidWith: 'momo' });
    }
    await order();                                                  // one still open
    const t = await today(db, ctx.shop.id);
    expect(t).toMatchObject({ paid: 3 * 5500, paidCount: 3, orderCount: 4 });
    expect(t.active).toHaveLength(1);
    expect(t.active[0].items).toHaveLength(2);
    const m = await customerMemory(db, ctx.shop.id, '237699881022');
    expect(m).toMatchObject({ orders: 4, spent: 16500, usual: 'Soya', paysBy: 'MoMo' });
  });
});
