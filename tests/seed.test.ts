import { describe, expect, it } from 'vitest';
import { refreshDemoOrders } from '@/db/seed';
import { today, customerMemory } from '@/lib/orders';
import { freshDb } from './helpers';

describe('demo shop', () => {
  it('builds a believable week in one go, and leaves it alone while it is fresh', async () => {
    const db = await freshDb();
    const shop = await refreshDemoOrders(db);
    const t = await today(db, shop.id);
    expect(t.active.map(o => o.status).sort()).toEqual(['cooking', 'new', 'new', 'ready']);
    expect(t.paid).toBeGreaterThan(0);
    expect(t.active.every(o => o.items.length > 0 && o.total === o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0))).toBe(true);
    expect((await customerMemory(db, shop.id, '237699881022')).orders).toBeGreaterThan(1);
    const again = await refreshDemoOrders(db);                    // not stale: nothing is wiped
    expect((await today(db, again.id)).active.map(o => o.id).sort()).toEqual(t.active.map(o => o.id).sort());
  });
});
