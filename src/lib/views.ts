import type { DB } from '@/db';
import type { Shop } from '@/db/schema';
import { customerMemory, today, type OrderWithItems } from './orders';
import { formatPhone } from './phone';

/** The shape the owner's inbox works with: plain JSON, phone numbers already formatted. */
export type OrderView = {
  id: string; number: number; status: OrderWithItems['status']; customerName: string; phone: string; phoneRaw: string;
  fulfilment: 'pickup' | 'delivery'; address: string; note: string; total: number; paymentStatus: OrderWithItems['paymentStatus'];
  readyInMinutes: number | null; createdAt: string; items: { name: string; qty: number; unitPrice: number }[];
  memory: Awaited<ReturnType<typeof customerMemory>>;
};
export type TodayView = { shop: { name: string; slug: string; isOpen: boolean; area: string }; paid: number; paidCount: number; orderCount: number; lastWeek: number; active: OrderView[] };

export async function todayView(db: DB, shop: Shop): Promise<TodayView> {
  const t = await today(db, shop.id);
  const active = await Promise.all(t.active.map(async o => ({
    id: o.id, number: o.number, status: o.status, customerName: o.customerName, phone: formatPhone(o.customerPhone), phoneRaw: o.customerPhone,
    fulfilment: o.fulfilment, address: o.address, note: o.note, total: o.total, paymentStatus: o.paymentStatus,
    readyInMinutes: o.readyInMinutes, createdAt: o.createdAt.toISOString(),
    items: o.items.map(i => ({ name: i.name, qty: i.qty, unitPrice: i.unitPrice })),
    memory: await customerMemory(db, shop.id, o.customerPhone),
  })));
  return { shop: { name: shop.name, slug: shop.slug, isOpen: shop.isOpen, area: shop.area }, paid: t.paid, paidCount: t.paidCount, orderCount: t.orderCount, lastWeek: t.lastWeek, active };
}
