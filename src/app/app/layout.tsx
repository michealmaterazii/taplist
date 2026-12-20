import { requireOwner } from '@/lib/session';
import { TabBar } from '@/components/TabBar';

export const dynamic = 'force-dynamic';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return <div className="app">{children}<TabBar /></div>;
}
