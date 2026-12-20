import type { Metadata } from 'next';
import { requireOwner } from '@/lib/session';
import { publicMenu } from '@/lib/shopdata';
import { MenuEditor } from './MenuEditor';

export const metadata: Metadata = { title: 'Menu' };

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { shop } = await requireOwner();
  const items = await publicMenu(shop.id);
  const welcome = (await searchParams).welcome === '1';
  return (<>
    <div className="large" style={{ paddingTop: 58 }}><span className="t-caps">{shop.name}</span><h1 className="t-large">Menu</h1></div>
    {welcome && <p className="card inset" style={{ marginTop: 12 }}><b>Your shop is ready.</b> <span className="t-sub">Add what you sell, then share your link from the Shop tab.</span></p>}
    <MenuEditor items={items.map(i => ({ id: i.id, name: i.name, note: i.note, price: i.price, category: i.category, imageUrl: i.imageUrl ?? '', available: i.available }))} />
  </>);
}
