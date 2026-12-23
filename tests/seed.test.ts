import { describe, expect, it } from 'vitest';
import { refreshDemoOrders } from '@/db/seed';
import { today, customerMemory } from '@/lib/orders';
import { freshDb } from './helpers';

describe('demo shop', () => {
  it('builds a believable week in one go, and leaves it alone while it is fresh', async () => {
    const db = await freshDb();
    const lunch = Date.UTC(2026, 11, 22, 12, 0);
    const shop = await refreshDemoOrders(db, true, lunch);
    const t = await today(db, shop.id, new Date(lunch));
    expect(t.active.map(o => o.status).sort()).toEqual(['cooking', 'new', 'new', 'ready']);
    expect(t.paid).toBeGreaterThan(0);
    expect(t.active.every(o => o.items.length > 0 && o.total === o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0))).toBe(true);
    expect((await customerMemory(db, shop.id, '237699881022')).orders).toBeGreaterThan(1);
    const again = await refreshDemoOrders(db, false, lunch);      // not stale: nothing is wiped
    expect((await today(db, again.id, new Date(lunch))).active.map(o => o.id).sort()).toEqual(t.active.map(o => o.id).sort());
  });
});

describe('demo numbers', () => {
  it('compares today with the same part of last week, so the change looks real', async () => {
    const db = await freshDb();
    const lunch = Date.UTC(2026, 11, 22, 12, 0);                 // 1 pm in Buea, so the test means the same thing at any hour
    const shop = await refreshDemoOrders(db, true, lunch);
    const t = await today(db, shop.id, new Date(lunch));
    const change = Math.round(((t.paid - t.lastWeek) / t.lastWeek) * 100);
    expect(t.lastWeek).toBeGreaterThan(0);
    expect(Math.abs(change)).toBeLessThan(100);
  });
});
