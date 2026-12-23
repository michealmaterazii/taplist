import { and, eq, inArray } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { makeDb, type DB } from './index';
import { menuItems, orderItems, orders, shops, users } from './schema';
import { normalisePhone } from '@/lib/phone';
import { token } from '@/lib/ids';

export const DEMO_PHONE = '237670000001';
export const DEMO_SLUG = 'molyko-kitchen';
const IMG = 'https://michealmaterazii.github.io/molyko-kitchen/assets/photos-mk/';

const MENU = [
  { name: 'Eru and water fufu', note: 'okok leaves, waterleaf, smoked fish', price: 2000, img: 'menu-eru.webp', category: 'Lunch' },
  { name: 'Egusi soup and fufu', note: 'melon seed, bitterleaf, beef', price: 2500, img: 'menu-egusi.webp', category: 'Lunch' },
  { name: 'Tomato stew and rice', note: 'beef, ripe plantain', price: 2500, img: 'menu-stew.webp', category: 'Lunch' },
  { name: 'Poisson braisé', note: 'grilled mackerel, bobolo, pepper', price: 5000, img: 'menu-fish.webp', category: 'Grills' },
  { name: 'Soya', note: 'spiced beef skewers, per stick', price: 500, img: 'menu-soya.webp', category: 'Grills' },
  { name: 'Fried plantain', note: 'ripe, one portion', price: 500, img: null, category: 'Sides' },
  { name: 'Folere juice', note: 'hibiscus, ginger, cold', price: 500, img: null, category: 'Drinks' },
];

const PEOPLE: [string, string][] = [
  ['Tabe N.', '699881022'], ['Mbah E.', '677123456'], ['Ayuk F.', '650001133'], ['Ebot B.', '681234567'],
  ['Nkeng K.', '672349911'], ['Fon L.', '655778800'], ['Ewane J.', '694412255'], ['Ngum S.', '679900123'],
];

/** Creates the demo owner, shop and menu if they don't exist yet. */
export async function ensureDemoShop(db: DB) {
  let owner = await db.query.users.findFirst({ where: eq(users.phone, DEMO_PHONE) });
  if (!owner) [owner] = await db.insert(users).values({ phone: DEMO_PHONE, name: 'Demo owner', passwordHash: await bcrypt.hash(token(24), 10) }).returning();
  let shop = await db.query.shops.findFirst({ where: eq(shops.slug, DEMO_SLUG) });
  if (!shop) {
    [shop] = await db.insert(shops).values({
      ownerId: owner.id, name: 'Molyko Kitchen', slug: DEMO_SLUG, whatsapp: '237650304701', area: 'Molyko, Buea',
      about: 'Cameroonian home cooking, two minutes from the UB gate.', coverUrl: IMG + 'hero.webp', prepMinutes: 20,
    }).returning();
    await db.insert(menuItems).values(MENU.map((m, i) => ({ shopId: shop!.id, name: m.name, note: m.note, price: m.price, imageUrl: m.img ? IMG + m.img : null, category: m.category, position: i })));
  }
  return { owner, shop };
}

/**
 * Gives the demo shop a believable week: finished orders spread over the last
 * seven days, and a few live ones waiting. Only resets when the demo has gone stale,
 * so two visitors at once don't wipe each other's clicks.
 */
export async function refreshDemoOrders(db: DB, force = false, now = Date.now()) {
  const { shop } = await ensureDemoShop(db);
  const live = await db.select().from(orders).where(and(eq(orders.shopId, shop.id), inArray(orders.status, ['new', 'cooking', 'ready'])));
  const stale = !live.length || live.every(o => now - o.createdAt.getTime() > 2 * 3600e3);
  if (!force && !stale) return shop;

  await db.delete(orders).where(eq(orders.shopId, shop.id));
  const menu = await db.select().from(menuItems).where(eq(menuItems.shopId, shop.id)).orderBy(menuItems.position);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const basket = () => {
    const m = new Map<string, number>();
    for (let k = 0, n = 1 + Math.floor(rnd() * 2); k < n; k++) { const it = pick(menu); m.set(it.id, (m.get(it.id) ?? 0) + 1 + Math.floor(rnd() * 3)); }
    return [...m].map(([id, qty]) => ({ id, qty }));
  };

  // Build the whole week in memory, then write it in two inserts: fast even on a
  // serverless function talking to a database in another building.
  type Row = typeof orders.$inferInsert & { lines: { id: string; qty: number }[] };
  const rows: Row[] = [];
  const add = (r: Omit<Row, 'shopId' | 'number' | 'publicToken' | 'total'>) => rows.push({ ...r, shopId: shop.id, number: 0, publicToken: token(18), total: 0 });
  const byId = new Map(menu.map(m => [m.id, m]));

  // the past week, finished and paid
  for (let d = 7; d >= 0; d--) {
    const n = d === 0 ? 15 : d === 7 ? 12 : 7 + Math.floor(rnd() * 5);      // a good day today, a little better than last week
    for (let i = 0; i < n; i++) {
      const [name, phone] = pick(PEOPLE);
      // today and the same day last week follow the same rhythm, so "on last week" compares like with like
      const when = d === 0 ? new Date(now - (35 + i * 14) * 60e3)
        : d === 7 ? new Date(now - 7 * 864e5 - (40 + i * 18) * 60e3)
        : new Date(now - d * 864e5 - (1 + rnd() * 8) * 3600e3);
      const done = new Date(when.getTime() + 25 * 60e3);
      add({ customerName: name, customerPhone: normalisePhone(phone)!, lines: basket(), status: 'done', paymentStatus: 'paid',
        paidWith: rnd() > 0.45 ? 'momo' : 'cash', readyInMinutes: 20, createdAt: when, acceptedAt: when, readyAt: done, doneAt: done, paidAt: done });
    }
  }
  // live right now
  const waiting: { who: [string, string]; lines: { id: string; qty: number }[]; mins: number; status: 'new' | 'cooking' | 'ready'; note?: string; delivery?: string }[] = [
    { who: PEOPLE[3], lines: [{ id: menu[2].id, qty: 1 }], mins: 24, status: 'ready' },
    { who: PEOPLE[2], lines: [{ id: menu[1].id, qty: 2 }, { id: menu[6].id, qty: 2 }], mins: 14, status: 'cooking', delivery: 'Bonduma, near the junction' },
    { who: PEOPLE[1], lines: [{ id: menu[0].id, qty: 2 }], mins: 7, status: 'new', note: 'Is it ready? I\'m at the gate' },
    { who: PEOPLE[0], lines: [{ id: menu[3].id, qty: 1 }, { id: menu[4].id, qty: 3 }], mins: 3, status: 'new', note: 'Less pepper please, I\'ll come at 1:30' },
  ];
  for (const l of waiting) {
    const when = new Date(now - l.mins * 60e3);
    add({ customerName: l.who[0], customerPhone: normalisePhone(l.who[1])!, lines: l.lines, status: l.status, note: l.note ?? '',
      fulfilment: l.delivery ? 'delivery' : 'pickup', address: l.delivery ?? '', createdAt: when,
      acceptedAt: l.status === 'new' ? null : when, readyInMinutes: l.status === 'new' ? null : 20, readyAt: l.status === 'ready' ? when : null });
  }

  rows.sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  rows.forEach((r, i) => { r.number = i + 1; r.total = r.lines.reduce((t, l) => t + byId.get(l.id)!.price * l.qty, 0); });
  await db.transaction(async tx => {
    const inserted = await tx.insert(orders).values(rows.map(({ lines: _l, ...o }) => o)).returning({ id: orders.id, number: orders.number });
    const idByNumber = new Map(inserted.map(o => [o.number, o.id]));
    await tx.insert(orderItems).values(rows.flatMap(r => r.lines.map(l => {
      const m = byId.get(l.id)!;
      return { orderId: idByNumber.get(r.number)!, menuItemId: m.id, name: m.name, unitPrice: m.price, qty: l.qty };
    })));
  });
  return shop;
}

// `npm run db:seed`
if (process.argv[1]?.endsWith('seed.ts')) {
  refreshDemoOrders(makeDb(), true).then(s => { console.log(`Demo shop ready: /s/${s.slug}`); process.exit(0); })
    .catch(e => { console.error(e); process.exit(1); });
}
