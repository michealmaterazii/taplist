'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { num } from '@/lib/money';
import { buzz } from '@/lib/spring';

type Status = 'new' | 'cooking' | 'ready' | 'done' | 'cancelled';
const STEPS: { s: Status; label: string }[] = [{ s: 'new', label: 'Sent' }, { s: 'cooking', label: 'Accepted' }, { s: 'ready', label: 'Ready' }, { s: 'done', label: 'Collected' }];

export function Tracker({ slug, token, shop, order }: {
  slug: string; token: string; shop: { name: string; phone: string; phoneRaw: string };
  order: { number: number; total: number; status: Status; line: string; fulfilment: 'pickup' | 'delivery'; items: { name: string; qty: number; unitPrice: number }[] };
}) {
  const [st, setSt] = useState({ status: order.status, line: order.line, paid: false });
  const [wa, setWa] = useState<string | null>(null);
  useEffect(() => { try { setWa(sessionStorage.getItem(`tl_wa_${token}`)); } catch { /* fine */ } }, [token]);

  useEffect(() => {
    if (st.status === 'done' || st.status === 'cancelled') return;
    const t = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      const r = await fetch(`/api/s/${slug}/orders/${token}`, { cache: 'no-store' });
      if (!r.ok) return;
      const n = await r.json();
      setSt(cur => { if (cur.status !== n.status) buzz([10, 40, 10]); return { status: n.status, line: n.line, paid: n.paymentStatus === 'paid' }; });
    }, 5000);
    return () => clearInterval(t);
  }, [slug, token, st.status]);

  const at = STEPS.findIndex(x => x.s === st.status);
  return (
    <main className="narrow" style={{ paddingTop: 40 }}>
      <div style={{ padding: '0 20px' }}>
        <span className="t-caps">{shop.name}</span>
        <h1 className="t-large" style={{ marginTop: 4 }}>Order #{order.number}</h1>
        <p style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-.02em', marginTop: 10 }} aria-live="polite">{st.line}</p>
      </div>

      {st.status !== 'cancelled' && <div className="inset" style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {STEPS.map((x, i) => <div key={x.s} style={{ flex: 1, height: 6, borderRadius: 9, background: i <= at ? 'var(--accent)' : 'var(--fill)', transition: 'background .4s' }} />)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 7 }} className="t-foot">
          {STEPS.map((x, i) => <span key={x.s} style={i <= at ? { color: 'var(--label)', fontWeight: 600 } : undefined}>{x.label}</span>)}
        </div>
      </div>}

      <div className="group inset" style={{ marginTop: 24 }}>
        {order.items.map((i, k) => <div className="cell" key={k}><span style={{ width: 28, fontWeight: 600, color: 'var(--label2)' }}>{i.qty}×</span><span className="grow"><b>{i.name}</b></span><span className="end num"><b>{num(i.qty * i.unitPrice)}</b></span></div>)}
        <div className="cell"><span className="grow"><b>Total</b></span><span className="end num"><b style={{ fontSize: 20 }}>{num(order.total)} F</b>{st.paid && <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Paid ✓</span>}</span></div>
      </div>

      <div className="inset" style={{ marginTop: 22, display: 'grid', gap: 8 }}>
        {wa && <a className="btn block big" href={wa} target="_blank" rel="noopener" style={{ background: '#25d366', color: '#05301a' }}>Also send it on WhatsApp</a>}
        <a className="btn-quiet" href={`tel:+${shop.phoneRaw}`}>Call {shop.name} · {shop.phone}</a>
        <Link className="btn-plain" href={`/s/${slug}`} style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}>Order something else</Link>
      </div>
      <p className="section-foot" style={{ textAlign: 'center', marginTop: 18 }}>Keep this page open: it updates by itself.</p>
    </main>
  );
}
