'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { ZodError } from 'zod';
import { db } from '@/db';
import { AuthError, SESSION_COOKIE, createSession, endSession, login, signup } from '@/lib/auth';
import { setSessionCookie } from '@/lib/session';

export type FormState = { error?: string; fields?: Record<string, string> };

const firstIssue = (e: unknown) =>
  e instanceof ZodError ? e.issues[0]?.message ?? 'Please check the form' : e instanceof AuthError ? e.message : 'Something went wrong. Try again.';

export async function signupAction(_: FormState, form: FormData): Promise<FormState> {
  const fields = Object.fromEntries(['name', 'phone', 'shopName', 'area'].map(k => [k, String(form.get(k) ?? '')]));
  try {
    const { user } = await signup(db(), { ...fields, password: String(form.get('password') ?? '') } as never);
    await setSessionCookie(await createSession(db(), user.id));
  } catch (e) { return { error: firstIssue(e), fields }; }
  redirect('/app/menu?welcome=1');
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const phone = String(form.get('phone') ?? '');
  try {
    const user = await login(db(), { phone, password: String(form.get('password') ?? '') });
    await setSessionCookie(await createSession(db(), user.id));
  } catch (e) { return { error: firstIssue(e), fields: { phone } }; }
  redirect('/app');
}

export async function logoutAction() {
  const jar = await cookies();
  await endSession(db(), jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  redirect('/');
}
