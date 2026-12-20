'use client';
import { useEffect, useRef } from 'react';

/** Content rises in once as it enters the screen. Nothing loops, nothing waits. */
export function Reveal({ children, delay = 0, as: Tag = 'div', className, style }: { children: React.ReactNode; delay?: number; as?: 'div' | 'section' | 'article' | 'li'; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.classList.add('in'); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <Tag ref={ref as never} className={`reveal${className ? ' ' + className : ''}`} style={{ ...style, transitionDelay: `${delay}ms` }}>{children}</Tag>;
}
