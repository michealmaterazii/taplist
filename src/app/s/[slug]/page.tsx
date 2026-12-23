import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicMenu, shopBySlug } from '@/lib/shopdata';
import { Storefront } from './Storefront';
import { db } from '@/db';
import { DEMO_SLUG, refreshDemoOrders } from '@/db/seed';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await shopBySlug((await params).slug);
  if (!shop) return { title: 'Shop not found' };
  return { title: shop.name, description: `${shop.about || 'Order online'} · ${shop.area}`, openGraph: { title: `${shop.name} on Taplist`, images: shop.coverUrl ? [shop.coverUrl] : [] } };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let shop = await shopBySlug(slug);
  if (!shop && slug === DEMO_SLUG) { await refreshDemoOrders(db()); shop = await shopBySlug(slug); }  // first visit on a fresh database
  if (!shop) notFound();
  const menu = await publicMenu(shop.id);
  return <Storefront
    shop={{ name: shop.name, slug: shop.slug, area: shop.area, about: shop.about, coverUrl: shop.coverUrl, isOpen: shop.isOpen, delivery: shop.delivery, prepMinutes: shop.prepMinutes }}
    menu={menu.map(m => ({ id: m.id, name: m.name, note: m.note, price: m.price, imageUrl: m.imageUrl, category: m.category, available: m.available }))} />;
}
