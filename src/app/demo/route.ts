import { NextResponse } from 'next/server';
import { db } from '@/db';
import { ensureDemoShop, refreshDemoOrders } from '@/db/seed';
import { createSession } from '@/lib/auth';
import { currentOwner, setSessionCookie } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * Opens the owner app for the landing page's live demo.
 * Someone already logged in keeps their own session and sees their own shop.
 */
export async function GET(req: Request) {
  if (!(await currentOwner())) {
    await refreshDemoOrders(db());
    const { owner } = await ensureDemoShop(db());
    await setSessionCookie(await createSession(db(), owner.id));
  }
  return NextResponse.redirect(new URL('/app', req.url));
}
