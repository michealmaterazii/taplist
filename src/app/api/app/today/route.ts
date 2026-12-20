import { db } from '@/db';
import { fail, json, ownerOr401 } from '@/lib/api';
import { settlePending } from '@/lib/payments';
import { todayView } from '@/lib/views';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const me = await ownerOr401();
    if (!me) return json({ error: 'Please log in' }, 401);
    await settlePending(db(), me.shop.id);                 // record Mobile Money that went through
    return json(await todayView(db(), me.shop));
  } catch (e) { return fail(e); }
}
