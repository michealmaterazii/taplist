'use server';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { refreshDemoOrders, ensureDemoShop } from '@/db/seed';
import { createSession } from '@/lib/auth';
import { setSessionCookie } from '@/lib/session';

/** Anyone can look around the demo shop as its owner, without signing up. */
export async function demoLoginAction() {
  await refreshDemoOrders(db());
  const { owner } = await ensureDemoShop(db());
  await setSessionCookie(await createSession(db(), owner.id));
  redirect('/app');
}
