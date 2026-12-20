'use server';
import { revalidatePath } from 'next/cache';
import { ZodError } from 'zod';
import { db } from '@/db';
import { requireOwner } from '@/lib/session';
import { addItem, removeItem, setAvailable, updateItem } from '@/lib/menu';

export type ItemState = { error?: string; ok?: number };
const read = (f: FormData) => ({ name: String(f.get('name') ?? ''), note: String(f.get('note') ?? ''), price: String(f.get('price') ?? '').replace(/[\s,.]/g, '') as unknown as number,
  category: String(f.get('category') ?? '') || 'Menu', imageUrl: String(f.get('imageUrl') ?? '') });

export async function saveItemAction(_: ItemState, f: FormData): Promise<ItemState> {
  const { shop } = await requireOwner();
  try {
    const id = String(f.get('id') ?? '');
    if (id) await updateItem(db(), shop.id, id, read(f)); else await addItem(db(), shop.id, read(f));
  } catch (e) { return { error: e instanceof ZodError ? e.issues[0]?.message : 'Could not save. Try again.' }; }
  revalidatePath('/app/menu');
  return { ok: Date.now() };
}
export async function toggleItemAction(id: string, available: boolean) {
  const { shop } = await requireOwner();
  await setAvailable(db(), shop.id, id, available);
  revalidatePath('/app/menu');
}
export async function removeItemAction(id: string) {
  const { shop } = await requireOwner();
  await removeItem(db(), shop.id, id);
  revalidatePath('/app/menu');
}
