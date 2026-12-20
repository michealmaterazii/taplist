import { and, eq } from 'drizzle-orm';
import type { DB } from '@/db';
import { orders, payments } from '@/db/schema';
import { token } from './ids';
import { OrderError } from './orders';

/**
 * Mobile Money behind one small interface, so the provider can change without
 * touching the app. "sandbox" simulates the customer approving on their phone;
 * "mtn" talks to the MTN MoMo Collections API (request-to-pay).
 */
export interface PaymentProvider {
  name: 'sandbox' | 'mtn';
  requestToPay(p: { amount: number; phone: string; reference: string; message: string }): Promise<void>;
  status(reference: string): Promise<'pending' | 'successful' | 'failed'>;
}

/** Simulated MoMo: the "customer" approves a few seconds after the request. */
export const sandbox: PaymentProvider = {
  name: 'sandbox',
  async requestToPay() {},
  async status() { return 'pending'; },     // resolved by time in settlePending()
};

export const SANDBOX_APPROVE_AFTER_MS = 6000;

/** MTN MoMo Collections: https://momodeveloper.mtn.com (credentials come from the environment). */
export const mtn: PaymentProvider = {
  name: 'mtn',
  async requestToPay({ amount, phone, reference, message }) {
    const res = await fetch(`${process.env.MOMO_BASE_URL}/collection/v1_0/requesttopay`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await mtnToken()}`,
        'X-Reference-Id': reference,
        'X-Target-Environment': process.env.MOMO_TARGET_ENVIRONMENT ?? 'sandbox',
        'Ocp-Apim-Subscription-Key': process.env.MOMO_SUBSCRIPTION_KEY ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: String(amount), currency: 'XAF', externalId: reference, payer: { partyIdType: 'MSISDN', partyId: phone }, payerMessage: message, payeeNote: message }),
    });
    if (res.status !== 202) throw new OrderError('Mobile Money did not accept the request. Try again.', 502);
  },
  async status(reference) {
    const res = await fetch(`${process.env.MOMO_BASE_URL}/collection/v1_0/requesttopay/${reference}`, {
      headers: { Authorization: `Bearer ${await mtnToken()}`, 'X-Target-Environment': process.env.MOMO_TARGET_ENVIRONMENT ?? 'sandbox', 'Ocp-Apim-Subscription-Key': process.env.MOMO_SUBSCRIPTION_KEY ?? '' },
    });
    const body = await res.json() as { status?: string };
    return body.status === 'SUCCESSFUL' ? 'successful' : body.status === 'FAILED' ? 'failed' : 'pending';
  },
};

async function mtnToken() {
  const basic = Buffer.from(`${process.env.MOMO_API_USER}:${process.env.MOMO_API_KEY}`).toString('base64');
  const res = await fetch(`${process.env.MOMO_BASE_URL}/collection/token/`, { method: 'POST', headers: { Authorization: `Basic ${basic}`, 'Ocp-Apim-Subscription-Key': process.env.MOMO_SUBSCRIPTION_KEY ?? '' } });
  return ((await res.json()) as { access_token: string }).access_token;
}

export const provider = (): PaymentProvider => (process.env.PAYMENTS_PROVIDER === 'mtn' ? mtn : sandbox);

/** The owner asks the customer to pay the order by Mobile Money. */
export async function requestMomo(db: DB, shopId: string, orderId: string, p: PaymentProvider = provider()) {
  const o = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.shopId, shopId)) });
  if (!o) throw new OrderError('Order not found', 404);
  if (o.paymentStatus === 'paid') throw new OrderError('This order is already paid', 409);
  if (o.status === 'cancelled') throw new OrderError('This order was cancelled', 409);
  const reference = p.name === 'mtn' ? crypto.randomUUID() : 'sbx_' + token(12);
  await p.requestToPay({ amount: o.total, phone: o.customerPhone, reference, message: `Order #${o.number}` });
  await db.insert(payments).values({ orderId, provider: p.name, reference, amount: o.total, phone: o.customerPhone });
  const [u] = await db.update(orders).set({ paymentStatus: 'requested' }).where(eq(orders.id, orderId)).returning();
  return u;
}

/**
 * Check pending payments for a shop and record the ones that went through.
 * Called when the owner's inbox refreshes, so no background worker is needed.
 */
export async function settlePending(db: DB, shopId: string, p: PaymentProvider = provider(), now = Date.now()) {
  const pending = await db.select({ pay: payments, order: orders }).from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(and(eq(orders.shopId, shopId), eq(payments.status, 'pending')));
  for (const { pay, order } of pending) {
    const s = p.name === 'sandbox'
      ? (now - pay.createdAt.getTime() >= SANDBOX_APPROVE_AFTER_MS ? 'successful' : 'pending')
      : await p.status(pay.reference);
    if (s === 'pending') continue;
    if (order.paymentStatus === 'paid') {           // paid some other way (cash) meanwhile: close the request
      await db.update(payments).set({ status: 'failed', updatedAt: new Date(now) }).where(eq(payments.id, pay.id));
      continue;
    }
    await db.update(payments).set({ status: s, updatedAt: new Date(now) }).where(eq(payments.id, pay.id));
    if (s === 'successful') await db.update(orders).set({ paymentStatus: 'paid', paidWith: 'momo', paidAt: new Date(now) }).where(eq(orders.id, order.id));
    else await db.update(orders).set({ paymentStatus: 'failed' }).where(eq(orders.id, order.id));
  }
}
