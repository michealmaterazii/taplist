import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { orderByToken, shopBySlug } from '@/lib/shopdata';
import { customerLine } from '@/lib/status';
import { formatPhone } from '@/lib/phone';
import { Tracker } from './Tracker';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your order', robots: { index: false } };

export default async function Track({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const shop = await shopBySlug(slug);
  const o = shop && await orderByToken(shop.id, token);
  if (!shop || !o) notFound();
  return <Tracker slug={slug} token={token} shop={{ name: shop.name, phone: formatPhone(shop.whatsapp), phoneRaw: shop.whatsapp }}
    order={{ number: o.number, total: o.total, status: o.status, line: customerLine(o), fulfilment: o.fulfilment, items: o.items.map(i => ({ name: i.name, qty: i.qty, unitPrice: i.unitPrice })) }} />;
}
