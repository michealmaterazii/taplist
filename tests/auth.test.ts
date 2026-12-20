import { describe, expect, it } from 'vitest';
import { createSession, endSession, login, sessionUser, signup } from '@/lib/auth';
import { freshDb } from './helpers';

describe('accounts', () => {
  it('signs up, logs in with any phone format, and keeps a session', async () => {
    const db = await freshDb();
    const { shop } = await signup(db, { name: 'Ebot', phone: '+237 680 00 11 22', password: 'long-enough', shopName: 'Upslope Gym' });
    expect(shop.slug).toBe('upslope-gym');
    const user = await login(db, { phone: '680001122', password: 'long-enough' });
    const raw = await createSession(db, user.id);
    expect((await sessionUser(db, raw))?.shop.name).toBe('Upslope Gym');
    await endSession(db, raw);
    expect(await sessionUser(db, raw)).toBeNull();
  });
  it('refuses wrong passwords, duplicate numbers, and gives each shop its own link', async () => {
    const db = await freshDb();
    await signup(db, { name: 'Ayuk', phone: '680001122', password: 'long-enough', shopName: 'Mama Shop' });
    await expect(login(db, { phone: '680001122', password: 'nope' })).rejects.toThrow("don't match");
    await expect(signup(db, { name: 'Bate', phone: '680001122', password: 'long-enough', shopName: 'Other Shop' })).rejects.toThrow('already has an account');
    const { shop } = await signup(db, { name: 'Che', phone: '690001122', password: 'long-enough', shopName: 'Mama Shop' });
    expect(shop.slug).toBe('mama-shop-2');
  });
});
