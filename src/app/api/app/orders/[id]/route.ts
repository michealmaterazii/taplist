import { z } from 'zod';
import { db } from '@/db';
import { fail, json, ownerOr401 } from '@/lib/api';
import { advanceOrder, cancelOrder } from '@/lib/orders';
import { requestMomo } from '@/lib/payments';

const body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('advance'), readyInMinutes: z.number().int().min(1).max(240).optional(), paidWith: z.enum(['cash', 'momo']).optional() }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('momo') }),
]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await ownerOr401();
    if (!me) return json({ error: 'Please log in' }, 401);
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) return json({ error: 'Order not found' }, 404);
    const b = body.parse(await req.json());
    const order = b.action === 'advance' ? await advanceOrder(db(), me.shop.id, id, b)
      : b.action === 'cancel' ? await cancelOrder(db(), me.shop.id, id)
      : await requestMomo(db(), me.shop.id, id);
    return json({ ok: true, status: order.status, paymentStatus: order.paymentStatus });
  } catch (e) { return fail(e); }
}
