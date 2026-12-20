import { headers } from 'next/headers';
import { db } from '@/db';
import { fail, json } from '@/lib/api';
import { placeOrder } from '@/lib/orders';
import { shopBySlug } from '@/lib/shopdata';
import { formatPhone, waLink } from '@/lib/phone';
import { num } from '@/lib/money';

// A small guard against someone flooding a shop with fake orders (per server instance).
const hits = new Map<string, number[]>();
function tooMany(key: string, limit = 8, windowMs = 10 * 60e3) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter(t => now - t < windowMs);
  list.push(now); hits.set(key, list);
  return list.length > limit;
}

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const shop = await shopBySlug(slug);
    if (!shop) return json({ error: 'Shop not found' }, 404);
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (tooMany(`${shop.id}:${ip}`)) return json({ error: 'Too many orders from here. Please call the shop.' }, 429);

    const { order, lines } = await placeOrder(db(), shop.id, await req.json());
    const base = process.env.APP_URL ?? new URL(req.url).origin;
    const track = `${base}/s/${shop.slug}/o/${order.publicToken}`;
    const text = [
      `Hello ${shop.name}, I just ordered on Taplist (#${order.number}):`,
      ...lines.map(l => `• ${l.qty}× ${l.name}`),
      `Total: ${num(order.total)} F · ${order.fulfilment === 'delivery' ? `delivery to ${order.address}` : 'pick-up'}`,
      order.note ? `Note: ${order.note}` : '',
      `Track it: ${track}`,
    ].filter(Boolean).join('\n');
    return json({ number: order.number, token: order.publicToken, total: order.total, whatsapp: waLink(shop.whatsapp, text), shopPhone: formatPhone(shop.whatsapp) }, 201);
  } catch (e) { return fail(e); }
}
