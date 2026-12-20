import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from '@/db';
import { menuItems, shops } from '@/db/schema';

export const itemInput = z.object({
  name: z.string().trim().min(2, 'Name the dish').max(60),
  note: z.string().trim().max(120).default(''),
  price: z.coerce.number().int('Whole francs only').min(25, 'At least 25 F').max(2_000_000),
  category: z.string().trim().min(1).max(30).default('Menu'),
  imageUrl: z.string().trim().url('Paste a full image link, starting with https://').max(500).optional().or(z.literal('')),
});

export async function addItem(db: DB, shopId: string, raw: z.input<typeof itemInput>) {
  const v = itemInput.parse(raw);
  const [{ p }] = await db.select({ p: sql<number>`coalesce(max(${menuItems.position}), 0) + 1` }).from(menuItems).where(eq(menuItems.shopId, shopId));
  const [item] = await db.insert(menuItems).values({ shopId, ...v, imageUrl: v.imageUrl || null, position: Number(p) }).returning();
  return item;
}
export async function updateItem(db: DB, shopId: string, id: string, raw: z.input<typeof itemInput>) {
  const v = itemInput.parse(raw);
  const [item] = await db.update(menuItems).set({ ...v, imageUrl: v.imageUrl || null }).where(and(eq(menuItems.id, id), eq(menuItems.shopId, shopId))).returning();
  return item;
}
export async function setAvailable(db: DB, shopId: string, id: string, available: boolean) {
  await db.update(menuItems).set({ available }).where(and(eq(menuItems.id, id), eq(menuItems.shopId, shopId)));
}
export async function removeItem(db: DB, shopId: string, id: string) {
  await db.delete(menuItems).where(and(eq(menuItems.id, id), eq(menuItems.shopId, shopId)));
}

export const shopInput = z.object({
  name: z.string().trim().min(2).max(60),
  area: z.string().trim().max(60),
  about: z.string().trim().max(200),
  prepMinutes: z.coerce.number().int().min(1).max(240),
  delivery: z.boolean(),
});
export async function updateShop(db: DB, shopId: string, raw: z.input<typeof shopInput>) {
  const v = shopInput.parse(raw);
  await db.update(shops).set(v).where(eq(shops.id, shopId));
}
export async function setOpen(db: DB, shopId: string, isOpen: boolean) {
  await db.update(shops).set({ isOpen }).where(eq(shops.id, shopId));
}
