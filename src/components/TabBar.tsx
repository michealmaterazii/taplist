'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/app', label: 'Today', icon: <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm4 3h8v1.6H8zm0 4h8v1.6H8zm0 4h5v1.6H8z" /> },
  { href: '/app/menu', label: 'Menu', icon: <path d="M5 3h14v18l-7-4-7 4z" /> },
  { href: '/app/shop', label: 'Shop', icon: <path d="M3 9.5 5 4h14l2 5.5a3 3 0 0 1-5.5 1.7 3 3 0 0 1-5 0A3 3 0 0 1 5 11.6V20h14v-8.4A3 3 0 0 1 3 9.5zM10 20v-5h4v5z" /> },
];

export function TabBar() {
  const path = usePathname();
  return (
    <footer className="tabbar"><nav aria-label="Main">
      {TABS.map(t => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{t.icon}</svg>{t.label}
        </Link>
      ))}
    </nav></footer>
  );
}
