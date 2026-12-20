'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { buzz, spring, type Spring } from '@/lib/spring';
import { num } from '@/lib/money';

type Item = { id: string; name: string; note: string; price: number; imageUrl: string | null; category: string; available: boolean };
type Shop = { name: string; slug: string; area: string; about: string; coverUrl: string | null; isOpen: boolean; delivery: boolean; prepMinutes: number };

const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k) ?? ''; localStorage.setItem(k, v); } catch { /* private mode */ } return ''; };

export function Storefront({ shop, menu }: { shop: Shop; menu: Item[] }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkout, setCheckout] = useState(false);
  const cats = useMemo(() => [...new Set(menu.map(m => m.category))], [menu]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = menu.reduce((s, m) => s + (cart[m.id] ?? 0) * m.price, 0);
  const add = (id: string, d: number) => { setCart(c => ({ ...c, [id]: Math.max(0, Math.min(50, (c[id] ?? 0) + d)) })); if (d > 0) buzz(4); };

  // the dock slides up from the bottom edge when the basket has something, and back down the same way
  const dock = useRef<HTMLDivElement>(null), ds = useRef<Spring | null>(null), dy = useRef(110);
  useEffect(() => {
    const to = count ? 0 : 110; if (ds.current?.target === to) return;
    const v = ds.current?.velocity ?? 0; ds.current?.stop();
    ds.current = spring({ from: dy.current, to, velocity: v, response: 0.35, onUpdate: n => { dy.current = n; if (dock.current) dock.current.style.transform = `translateY(${n}%)`; } });
  }, [count]);

  return (
    <main style={{ maxWidth: 560, margin: '0 auto', paddingBottom: 140 }}>
      <header style={{ height: 280, position: 'relative', background: shop.coverUrl ? `#222 url(${shop.coverUrl}) center/cover` : 'linear-gradient(160deg,#0f9d6a,#0b6b48)', color: '#fff' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(0,0,0,.05) 35%,rgba(0,0,0,.72))' }} />
        <div style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, padding: '5px 10px', borderRadius: 99, background: 'rgba(255,255,255,.2)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', marginBottom: 10 }}>
            <i style={{ width: 7, height: 7, borderRadius: '50%', background: shop.isOpen ? '#30d158' : '#ff453a' }} />
            {shop.isOpen ? `Open · ready in about ${shop.prepMinutes} min` : 'Closed right now'}
          </span>
          <h1 style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05 }}>{shop.name}</h1>
          <p style={{ fontSize: 15, opacity: .88, marginTop: 4 }}>{shop.area}{shop.delivery ? ' · pick-up or delivery' : ' · pick-up'}</p>
        </div>
      </header>
      {shop.about && <p className="t-sub" style={{ padding: '16px 20px 0' }}>{shop.about}</p>}

      {cats.map(cat => (
        <section key={cat}>
          <h2 className="t-caps section-head">{cat}</h2>
          <div className="group inset" style={{ ['--sep-left' as string]: '86px' }}>
            {menu.filter(m => m.category === cat).map(m => {
              const q = cart[m.id] ?? 0;
              return (
                <div className="cell" key={m.id} style={{ opacity: m.available ? 1 : .45 }}>
                  {m.imageUrl
                    ? <img src={m.imageUrl} alt="" width={58} height={58} loading="lazy" style={{ width: 58, height: 58, borderRadius: 12, objectFit: 'cover', flex: 'none' }} />
                    : <span style={{ width: 58, height: 58, borderRadius: 12, background: 'var(--fill)', display: 'grid', placeItems: 'center', fontWeight: 700, color: 'var(--label2)', flex: 'none' }}>{m.name[0]}</span>}
                  <span className="grow"><b>{m.name}</b>{m.note && <span>{m.note}</span>}
                    <span style={{ color: 'var(--label)', fontWeight: 600 }} className="num">{m.available ? `${num(m.price)} F` : 'Finished for today'}</span></span>
                  {m.available && shop.isOpen && (
                    <div className={`step${q ? '' : ' zero'}`}>
                      <button className="minus" aria-label={`One less ${m.name}`} onClick={() => add(m.id, -1)}>−</button>
                      <output aria-live="polite">{q}</output>
                      <button className="plus" aria-label={`Add ${m.name}`} onClick={() => add(m.id, 1)}>+</button>
                    </div>)}
                </div>);
            })}
          </div>
        </section>
      ))}
      <p className="section-foot" style={{ marginTop: 14 }}>Pay with Mobile Money or cash. No account needed. Powered by <a href="/" style={{ color: 'var(--accent)' }}>Taplist</a>.</p>

      <div className="dock" ref={dock} style={{ transform: 'translateY(110%)' }}>
        <div className="in">
          <div className="grow"><b className="num">{num(total)} F</b><span className="t-foot">{count} {count === 1 ? 'item' : 'items'}</span></div>
          <button className="btn" onClick={() => setCheckout(true)}>Continue</button>
        </div>
      </div>

      <Checkout open={checkout} onClose={() => setCheckout(false)} shop={shop} cart={cart} menu={menu} total={total} />
    </main>
  );
}

function Checkout({ open, onClose, shop, cart, menu, total }: { open: boolean; onClose(): void; shop: Shop; cart: Record<string, number>; menu: Item[]; total: number }) {
  const router = useRouter();
  const el = useRef<HTMLFormElement>(null), scrim = useRef<HTMLDivElement>(null), s = useRef<Spring | null>(null), y = useRef(100);
  const [how, setHow] = useState<'pickup' | 'delivery'>('pickup');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState({ name: '', phone: '' });
  useEffect(() => setSaved({ name: remember('tl_name'), phone: remember('tl_phone') }), []);

  useEffect(() => {
    const to = open ? 0 : 105, v = s.current?.velocity ?? 0; s.current?.stop();
    s.current = spring({ from: y.current, to, velocity: v, response: 0.34, onUpdate: n => {
      y.current = n; if (el.current) el.current.style.transform = `translateY(${n}%)`;
      if (scrim.current) { const p = 1 - Math.min(1, n / 100); scrim.current.style.opacity = String(p * .32); scrim.current.style.pointerEvents = p > .05 ? 'auto' : 'none'; }
    } });
  }, [open]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(null); setBusy(true);
    const f = new FormData(e.currentTarget);
    const body = {
      customerName: String(f.get('name') ?? ''), customerPhone: String(f.get('phone') ?? ''), fulfilment: how,
      address: String(f.get('address') ?? ''), note: String(f.get('note') ?? ''),
      items: Object.entries(cart).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty })),
    };
    const r = await fetch(`/api/s/${shop.slug}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const res = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); setErr(res.error ?? 'Something went wrong'); buzz([20, 60, 20]); return; }
    remember('tl_name', body.customerName); remember('tl_phone', body.customerPhone);
    try { sessionStorage.setItem(`tl_wa_${res.token}`, res.whatsapp); } catch { /* fine */ }
    buzz([10, 40, 10]);
    router.push(`/s/${shop.slug}/o/${res.token}?new=1`);
  };

  const lines = menu.filter(m => cart[m.id]);
  return (<>
    <div className="scrim" ref={scrim} onClick={onClose} />
    <form className="sheet" ref={el} onSubmit={submit} style={{ transform: 'translateY(105%)', height: 'auto', maxHeight: 'calc(100dvh - 48px)' }} aria-label="Your order">
      <div className="head" style={{ paddingTop: 14 }}><h2 className="t-title">Your order</h2><button type="button" className="close" onClick={onClose} aria-label="Close">✕</button></div>
      <div className="body">
        <div className="group">
          {lines.map(m => <div className="cell" key={m.id}><span style={{ width: 28, fontWeight: 600, color: 'var(--label2)' }}>{cart[m.id]}×</span><span className="grow"><b>{m.name}</b></span><span className="end num"><b>{num(cart[m.id] * m.price)}</b></span></div>)}
          <div className="cell"><span className="grow"><b>Total</b></span><span className="end num"><b style={{ fontSize: 20 }}>{num(total)} F</b></span></div>
        </div>
        {shop.delivery && <div className="seg" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
          {(['pickup', 'delivery'] as const).map(h => <button type="button" key={h} onClick={() => setHow(h)} style={h === how ? { background: 'var(--card)', boxShadow: '0 3px 8px rgba(0,0,0,.12)' } : undefined}>{h === 'pickup' ? 'I\'ll pick it up' : 'Deliver to me'}</button>)}
        </div>}
        <div className="group" style={{ marginTop: 16 }} key={saved.phone}>
          <label className="field"><span>Your name</span><input name="name" autoComplete="name" defaultValue={saved.name} placeholder="Tabe" required /></label>
          <label className="field"><span>Your phone (for WhatsApp and Mobile Money)</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={saved.phone} placeholder="6 70 12 34 56" required /></label>
          {how === 'delivery' && <label className="field"><span>Where should we bring it?</span><input name="address" placeholder="Bonduma, near the junction" required /></label>}
          <label className="field"><span>Note for the shop (optional)</span><input name="note" placeholder="Less pepper, please" maxLength={300} /></label>
        </div>
        {err && <p className="error" style={{ margin: '12px 4px 0' }} role="alert">{err}</p>}
      </div>
      <div className="foot"><button className="btn block big" disabled={busy}>{busy ? 'Sending…' : `Send order · ${num(total)} F`}</button>
        <p className="t-foot" style={{ textAlign: 'center', marginTop: 8 }}>The shop gets it at once. You can follow it live.</p></div>
    </form>
  </>);
}
