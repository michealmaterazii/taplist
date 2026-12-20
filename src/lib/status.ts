import type { Order } from '@/db/schema';

export type Status = Order['status'];

/** The one way an order moves forward. Anything else is refused. */
export const NEXT: Record<Status, Status | null> = { new: 'cooking', cooking: 'ready', ready: 'done', done: null, cancelled: null };

export const LABEL: Record<Status, string> = { new: 'New', cooking: 'Cooking', ready: 'Ready', done: 'Done', cancelled: 'Cancelled' };

/** Words for the owner's one primary button, per status. */
export const ACTION: Record<Status, string | null> = {
  new: 'Accept', cooking: 'Mark ready', ready: 'Mark collected', done: null, cancelled: null,
};

/** What the customer sees on their tracking page. */
export function customerLine(o: Pick<Order, 'status' | 'readyInMinutes' | 'fulfilment'>): string {
  switch (o.status) {
    case 'new': return 'Sent. Waiting for the shop to accept.';
    case 'cooking': return `Accepted. Ready in about ${o.readyInMinutes ?? 20} minutes.`;
    case 'ready': return o.fulfilment === 'delivery' ? 'Ready. On its way to you.' : 'Ready. You can pick it up now.';
    case 'done': return 'Collected. Thank you!';
    case 'cancelled': return 'Cancelled by the shop.';
  }
}
