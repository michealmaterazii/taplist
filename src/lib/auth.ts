import { and, eq, gt } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { DB } from '@/db';
import { sessions, shops, users, type Shop, type User } from '@/db/schema';
import { normalisePhone } from './phone';
import { sha256, slugify, token } from './ids';

export const SESSION_COOKIE = 'tl_session';
export const SESSION_DAYS = 30;

export const signupInput = z.object({
  name: z.string().trim().min(2, 'Your name, please').max(60),
  phone: z.string().trim().refine(p => normalisePhone(p) !== null, 'A Cameroon phone number, e.g. 6 70 12 34 56'),
  password: z.string().min(8, 'At least 8 characters').max(200),
  shopName: z.string().trim().min(2, 'Name your shop').max(60),
  area: z.string().trim().max(60).default('Buea'),
});
export const loginInput = z.object({ phone: z.string().trim(), password: z.string().min(1) });

export class AuthError extends Error {}

export async function signup(db: DB, raw: z.input<typeof signupInput>) {
  const v = signupInput.parse(raw);
  const phone = normalisePhone(v.phone)!;
  if (await db.query.users.findFirst({ where: eq(users.phone, phone) })) throw new AuthError('This number already has an account. Log in instead.');
  const passwordHash = await bcrypt.hash(v.password, 10);
  return db.transaction(async tx => {
    const [user] = await tx.insert(users).values({ phone, name: v.name, passwordHash }).returning();
    const slug = await uniqueSlug(tx as unknown as DB, slugify(v.shopName));
    const [shop] = await tx.insert(shops).values({ ownerId: user.id, name: v.shopName, slug, whatsapp: phone, area: v.area || 'Buea' }).returning();
    return { user, shop };
  });
}

export async function uniqueSlug(db: DB, base: string) {
  for (let i = 0; i < 50; i++) {
    const s = i ? `${base}-${i + 1}` : base;
    if (!(await db.query.shops.findFirst({ where: eq(shops.slug, s) }))) return s;
  }
  return `${base}-${token(4).toLowerCase()}`;
}

export async function login(db: DB, raw: z.input<typeof loginInput>) {
  const v = loginInput.parse(raw);
  const phone = normalisePhone(v.phone);
  const user = phone ? await db.query.users.findFirst({ where: eq(users.phone, phone) }) : undefined;
  // compare even when the user is missing, so timing doesn't reveal which numbers exist
  const ok = await bcrypt.compare(v.password, user?.passwordHash ?? '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
  if (!user || !ok) throw new AuthError('That number and password don\'t match.');
  return user;
}

/** Returns the raw token for the cookie; only its hash is stored. */
export async function createSession(db: DB, userId: string) {
  const raw = token(32);
  await db.insert(sessions).values({ id: sha256(raw), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5) });
  return raw;
}

export async function sessionUser(db: DB, raw: string | undefined): Promise<{ user: User; shop: Shop } | null> {
  if (!raw) return null;
  const row = await db.select({ user: users }).from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(raw)), gt(sessions.expiresAt, new Date()))).limit(1);
  if (!row[0]) return null;
  const shop = await db.query.shops.findFirst({ where: eq(shops.ownerId, row[0].user.id) });
  return shop ? { user: row[0].user, shop } : null;
}

export async function endSession(db: DB, raw: string | undefined) {
  if (raw) await db.delete(sessions).where(eq(sessions.id, sha256(raw)));
}
