import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { OrderError } from './orders';
import { AuthError } from './auth';
import { currentOwner } from './session';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/** Turns known errors into clear JSON; hides everything else. */
export function fail(e: unknown) {
  if (e instanceof ZodError) return json({ error: e.issues[0]?.message ?? 'Please check the form', field: e.issues[0]?.path.join('.') }, 400);
  if (e instanceof OrderError) return json({ error: e.message }, e.status);
  if (e instanceof AuthError) return json({ error: e.message }, 401);
  console.error(e);
  return json({ error: 'Something went wrong. Try again.' }, 500);
}

export async function ownerOr401() {
  const me = await currentOwner();
  return me ?? null;
}
