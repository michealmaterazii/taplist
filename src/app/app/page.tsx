import type { Metadata } from 'next';
import { db } from '@/db';
import { requireOwner } from '@/lib/session';
import { settlePending } from '@/lib/payments';
import { todayView } from '@/lib/views';
import { Inbox } from './Inbox';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  const { shop } = await requireOwner();
  await settlePending(db(), shop.id);
  return <Inbox initial={await todayView(db(), shop)} />;
}
