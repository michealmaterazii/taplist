'use server';
import { revalidatePath } from 'next/cache';
import { ZodError } from 'zod';
import { db } from '@/db';
import { requireOwner } from '@/lib/session';
import { setOpen, updateShop } from '@/lib/menu';

export async function setOpenAction(open: boolean) {
  const { shop } = await requireOwner();
  await setOpen(db(), shop.id, open);
  revalidatePath('/app', 'layout');
}
export type ShopState = { error?: string; ok?: number };
export async function saveShopAction(_: ShopState, f: FormData): Promise<ShopState> {
  const { shop } = await requireOwner();
  try {
    await updateShop(db(), shop.id, { name: String(f.get('name')), area: String(f.get('area')), about: String(f.get('about') ?? ''), prepMinutes: Number(f.get('prepMinutes')), delivery: f.get('delivery') === 'on' });
  } catch (e) { return { error: e instanceof ZodError ? e.issues[0]?.message : 'Could not save.' }; }
  revalidatePath('/app', 'layout');
  return { ok: Date.now() };
}
