'use client';
import { useEffect, useRef, useState } from 'react';

/** The real app, twice: a customer phone ordering and the owner's phone receiving. */
export function LiveDemo() {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [narrow, setNarrow] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const fit = () => {
      const w = wrap.current?.clientWidth ?? 900, two = 390 * 2 + 64;
      const isNarrow = w < two * 0.72;                 // side by side would shrink below readable
      setNarrow(isNarrow);
      setScale(isNarrow ? Math.min(1, (w - 24) / 390) : Math.min(1, (w - 40) / two));
    };
    fit(); addEventListener('resize', fit);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '200px' });
    if (wrap.current) io.observe(wrap.current);
    return () => { removeEventListener('resize', fit); io.disconnect(); };
  }, []);
  const phone = (src: string, label: string, title: string) => (
    <figure style={{ margin: 0, textAlign: 'center' }}>
      <div className="device" style={{ width: 390 * scale, height: 780 * scale }}>
        <div style={{ width: 390, height: 780, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          {on ? <iframe src={src} title={title} loading="lazy" style={{ width: 390, height: 780, border: 0, display: 'block' }} />
              : <div style={{ width: 390, height: 780, background: 'var(--bg)' }} />}
        </div>
      </div>
      <figcaption className="t-foot" style={{ marginTop: 14 }}>{label}</figcaption>
    </figure>
  );
  return (
    <div ref={wrap} style={{ display: 'flex', justifyContent: 'center', gap: 64 * scale, flexWrap: 'wrap' }}>
      {phone('/s/molyko-kitchen', 'Customer · tap dishes, then “Continue”', 'Demo shop, customer view')}
      {narrow
        ? <div style={{ width: '100%', textAlign: 'center' }}><a className="btn-quiet big-quiet" href="/demo" target="_blank" rel="noopener">Then open the owner app to see it arrive ↗</a></div>
        : phone('/demo', 'Owner · the order arrives here in seconds', 'Demo shop, owner view')}
    </div>
  );
}
