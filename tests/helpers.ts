import { makeDb, type DB } from '@/db';
import { runMigrations } from '@/db/migrate';
import { menuItems } from '@/db/schema';
import { signup } from '@/lib/auth';

export async function freshDb(): Promise<DB> {
  const db = makeDb('', 'memory://');
  await runMigrations(db, '');
  return db;
}

export async function shopWithMenu(db: DB) {
  const { user, shop } = await signup(db, { name: 'Ngozi', phone: '670 12 34 56', password: 'secret-pass', shopName: 'Molyko Kitchen' });
  const items = await db.insert(menuItems).values([
    { shopId: shop.id, name: 'Eru and water fufu', price: 2000, position: 1 },
    { shopId: shop.id, name: 'Soya', price: 500, position: 2 },
    { shopId: shop.id, name: 'Poisson braisé', price: 5000, position: 3, available: false },
  ]).returning();
  return { user, shop, eru: items[0], soya: items[1], fish: items[2] };
}
