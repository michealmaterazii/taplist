import { fail, json } from '@/lib/api';
import { orderByToken, shopBySlug } from '@/lib/shopdata';
import { customerLine } from '@/lib/status';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ slug: string; token: string }> }) {
  try {
    const { slug, token } = await params;
    const shop = await shopBySlug(slug);
    const o = shop && await orderByToken(shop.id, token);
    if (!o) return json({ error: 'Order not found' }, 404);
    return json({ status: o.status, line: customerLine(o), paymentStatus: o.paymentStatus });
  } catch (e) { return fail(e); }
}
