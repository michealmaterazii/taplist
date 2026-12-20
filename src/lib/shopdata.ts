import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { menuItems, orderItems, orders, shops } from '@/db/schema';

export async function shopBySlug(slug: string) {
  return db().query.shops.findFirst({ where: eq(shops.slug, slug) });
}
export async function publicMenu(shopId: string) {
  return db().select().from(menuItems).where(eq(menuItems.shopId, shopId)).orderBy(asc(menuItems.position), asc(menuItems.name));
}
export async function orderByToken(shopId: string, publicToken: string) {
  const o = await db().query.orders.findFirst({ where: and(eq(orders.shopId, shopId), eq(orders.publicToken, publicToken)) });
  if (!o) return null;
  const items = await db().select().from(orderItems).where(eq(orderItems.orderId, o.id));
  return { ...o, items };
}
