import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { SESSION_COOKIE, SESSION_DAYS, sessionUser } from './auth';

export async function currentOwner() {
  const jar = await cookies();
  return sessionUser(db(), jar.get(SESSION_COOKIE)?.value);
}

export async function requireOwner() {
  const me = await currentOwner();
  if (!me) redirect('/login');
  return me;
}

export async function setSessionCookie(raw: string) {
  (await cookies()).set(SESSION_COOKIE, raw, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 86400,
  });
}
