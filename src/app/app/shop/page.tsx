import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { requireOwner } from '@/lib/session';
import { formatPhone } from '@/lib/phone';
import { logoutAction } from '../../(auth)/actions';
import { ShopSettings } from './ShopSettings';

export const metadata: Metadata = { title: 'Shop' };

export default async function ShopPage() {
  const { shop, user } = await requireOwner();
  const h = await headers();
  const base = process.env.APP_URL ?? `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
  const link = `${base}/s/${shop.slug}`;
  return (<>
    <div className="large" style={{ paddingTop: 58 }}><span className="t-caps">{user.name} · {formatPhone(user.phone)}</span><h1 className="t-large">Shop</h1></div>
    <ShopSettings link={link} shop={{ name: shop.name, area: shop.area, about: shop.about, prepMinutes: shop.prepMinutes, delivery: shop.delivery, isOpen: shop.isOpen }} />
    <form action={logoutAction} className="inset" style={{ marginTop: 28 }}><button className="btn-plain" style={{ color: 'var(--red)' }}>Log out</button></form>
  </>);
}
