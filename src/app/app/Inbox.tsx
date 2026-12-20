'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { OrderView, TodayView } from '@/lib/views';
import { ACTION, LABEL, type Status } from '@/lib/status';
import { buzz, project, rubber, spring, type Spring } from '@/lib/spring';
import { num } from '@/lib/money';

const TABS: Status[] = ['new', 'cooking', 'ready'];
const COLORS = ['#ff9f0a', '#5e5ce6', '#30b0c7', '#ff375f', '#34c759', '#af52de', '#0a84ff'];
const POLL_MS = 4000;

const minsAgo = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]!.toUpperCase()).join('');
const colorFor = (s: string) => COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

export function Inbox({ initial }: { initial: TodayView }) {
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<Status>('new');
  const [open, setOpen] = useState<OrderView | null>(null);
  const [, tick] = useState(0);                                   // re-render each minute so "x min" stays true
  const known = useRef(new Set(initial.active.map(o => o.id)));
  const [banner, setBanner] = useState<OrderView | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch('/api/app/today', { cache: 'no-store' });
    if (r.status === 401) { location.href = '/login'; return; }
    if (!r.ok) return;
    const next: TodayView = await r.json();
    const fresh = next.active.filter(o => !known.current.has(o.id));
    next.active.forEach(o => known.current.add(o.id));
    if (fresh.length) { setBanner(fresh[fresh.length - 1]); buzz([10, 40, 10]); }
    setData(next);
    setOpen(cur => cur ? next.active.find(o => o.id === cur.id) ?? cur : cur);
  }, []);

  useEffect(() => {
    let t: ReturnType<typeof setInterval>;
    const start = () => { clearInterval(t); t = setInterval(() => document.visibilityState === 'visible' && refresh(), POLL_MS); };
    start();
    const vis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', vis);
    const m = setInterval(() => tick(x => x + 1), 30000);
    return () => { clearInterval(t); clearInterval(m); document.removeEventListener('visibilitychange', vis); };
  }, [refresh]);

  const counts = Object.fromEntries(TABS.map(s => [s, data.active.filter(o => o.status === s).length])) as Record<Status, number>;
  const rows = data.active.filter(o => o.status === tab);
  const change = data.lastWeek ? Math.round(((data.paid - data.lastWeek) / data.lastWeek) * 100) : null;

  return (
    <>
      <LargeTitle caps={`${data.shop.name} · ${data.shop.isOpen ? 'open' : 'closed'}`} title="Today" />

      <section className="card inset" style={{ marginTop: 12 }}>
        <div className="t-sub">Paid today</div>
        <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-.045em', lineHeight: 1.05 }} className="num">
          <CountUp value={data.paid} /> <small style={{ fontSize: 24, fontWeight: 700, color: 'var(--label2)', letterSpacing: '-.02em' }}>F</small>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          {change !== null && <span className={`pill ${change >= 0 ? 'green' : 'orange'}`}>{change >= 0 ? '↑' : '↓'} {Math.abs(change)}% on last week</span>}
          <span className="pill">{data.orderCount} {data.orderCount === 1 ? 'order' : 'orders'} today</span>
        </div>
      </section>

      <Segmented tabs={TABS} value={tab} onChange={s => { setTab(s); buzz(5); }} counts={counts} />

      {rows.length ? (
        <div className="group inset" style={{ marginTop: 14, ['--sep-left' as string]: '68px' }}>
          {rows.map(o => <Row key={o.id} o={o} onOpen={() => setOpen(o)} />)}
        </div>
      ) : (
        <p className="t-sub" style={{ textAlign: 'center', padding: '40px 24px' }}>
          {tab === 'new' ? 'No new orders. Share your shop link to get some.' : tab === 'cooking' ? 'Nothing cooking right now.' : 'Nothing waiting for pick-up.'}
        </p>
      )}
      {rows.length > 0 && <p className="section-foot">{tab === 'new' ? 'Oldest first. Tap an order to accept it.' : tab === 'cooking' ? 'Tap one when it\'s ready; the customer sees it at once.' : 'Waiting to be collected or delivered.'}</p>}

      <Sheet order={open} onClose={() => setOpen(null)} onChanged={refresh} />
      <Banner order={banner} onTap={o => { setTab('new'); setOpen(o); setBanner(null); }} onGone={() => setBanner(null)} />
    </>
  );
}

/* ---------- large title that hands over to a translucent bar ---------- */
function LargeTitle({ caps, title }: { caps: string; title: string }) {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => {
      const y = scrollY; setOn(y > 44);
      if (ref.current) { ref.current.style.opacity = String(Math.max(0, 1 - y / 50)); ref.current.style.transform = y < 0 ? `scale(${1 + Math.min(0.08, -y / 900)})` : ''; }
    };
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  return (<>
    <div className={`navbar${on ? ' on' : ''}`}><b className="t-headline">{title}</b></div>
    <div className="large" ref={ref} style={{ transformOrigin: 'left bottom' }}><span className="t-caps">{caps}</span><h1 className="t-large">{title}</h1></div>
  </>);
}

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const s = useRef<Spring | null>(null), cur = useRef(value);
  useEffect(() => {
    if (value === cur.current) return;
    s.current?.stop();
    s.current = spring({ from: cur.current, to: value, response: 0.6, onUpdate: x => { cur.current = x; setShown(x); } });
  }, [value]);
  return <>{num(shown)}</>;
}

/* ---------- segmented control with a spring thumb ---------- */
function Segmented({ tabs, value, onChange, counts }: { tabs: Status[]; value: Status; onChange(s: Status): void; counts: Record<Status, number> }) {
  const thumb = useRef<HTMLSpanElement>(null), wrap = useRef<HTMLDivElement>(null);
  const s = useRef<Spring | null>(null), x = useRef(0);
  useLayoutEffect(() => {
    const w = (wrap.current!.clientWidth - 4) / tabs.length, to = tabs.indexOf(value) * w;
    thumb.current!.style.width = w + 'px';
    if (!s.current && x.current === 0) { x.current = to; thumb.current!.style.transform = `translateX(${to}px)`; return; }
    const v = s.current?.velocity ?? 0; s.current?.stop();
    s.current = spring({ from: x.current, to, velocity: v, response: 0.3, onUpdate: n => { x.current = n; thumb.current!.style.transform = `translateX(${n}px)`; } });
  }, [value, tabs]);
  return (
    <div className="seg inset" ref={wrap} style={{ marginTop: 22, gridTemplateColumns: `repeat(${tabs.length},1fr)` }} role="tablist">
      <span className="thumb" ref={thumb} />
      {tabs.map(t => (
        <button key={t} role="tab" aria-selected={t === value} onPointerDown={() => onChange(t)} onKeyDown={e => e.key === 'Enter' && onChange(t)}>
          {LABEL[t]}{counts[t] > 0 && <span className={`badge${t === 'new' ? '' : ' zero'}`}>{counts[t]}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- one order in the list: feedback on press, commit on release ---------- */
function Row({ o, onOpen }: { o: OrderView; onOpen(): void }) {
  const [press, setPress] = useState(false);
  const m = minsAgo(o.createdAt);
  return (
    <button className={`cell${press ? ' press' : ''}`} onPointerDown={() => setPress(true)} onPointerLeave={() => setPress(false)}
      onPointerCancel={() => setPress(false)} onClick={() => { setPress(false); onOpen(); }}>
      <span className="avatar" style={{ background: colorFor(o.phoneRaw) }}>{initials(o.customerName)}</span>
      <span className="grow"><b>{o.customerName}</b><span>{o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</span></span>
      <span className="end"><b>{num(o.total)} F</b>
        <span style={m >= 20 && o.status !== 'ready' ? { color: 'var(--orange)', fontWeight: 600 } : undefined}>{m ? `${m} min` : 'now'}{o.fulfilment === 'delivery' ? ' · 🛵' : ''}</span></span>
      <svg className="chev" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5 6.5 6.5 1.5 11.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
    </button>
  );
}

/* ---------- the order sheet: drag 1:1, flick to dismiss, rubber-band, interruptible ---------- */
function Sheet({ order, onClose, onChanged }: { order: OrderView | null; onClose(): void; onChanged(): Promise<void> }) {
  const el = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null);
  const y = useRef<number | null>(null), s = useRef<Spring | null>(null);
  const [shown, setShown] = useState<OrderView | null>(order);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mins, setMins] = useState(20);

  const H = () => el.current?.offsetHeight ?? 800;
  const set = (v: number) => {
    y.current = v; el.current!.style.transform = `translateY(${v}px)`;
    const p = 1 - Math.min(1, Math.max(0, v / H()));
    scrim.current!.style.opacity = String(p * 0.32); scrim.current!.style.pointerEvents = p > 0.05 ? 'auto' : 'none';
  };
  const go = (to: number, velocity = 0, damping = 1, then?: () => void) => {
    s.current?.stop();
    s.current = spring({ from: y.current ?? H(), to, velocity, damping, response: 0.32, onUpdate: set, onDone: then });
  };

  useEffect(() => {
    if (order) { setShown(order); setDone(null); setErr(null); go(0); }      // opening: critically damped
    else if (y.current !== null) go(H(), 0, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id]);
  useEffect(() => { if (order) setShown(order); }, [order]);

  const close = (v = 0) => go(H(), v, 1, onClose);

  const onGrab = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const t = e.currentTarget as HTMLElement; t.setPointerCapture(e.pointerId);
    s.current?.stop();                                                    // catch it mid-flight, from the live value
    const startY = e.clientY, base = y.current ?? 0, hist = [{ y: e.clientY, t: e.timeStamp }];
    const move = (ev: PointerEvent) => {
      let v = base + ev.clientY - startY;
      if (v < 0) v = -rubber(-v, H());
      set(v); hist.push({ y: ev.clientY, t: ev.timeStamp }); if (hist.length > 6) hist.shift();
    };
    const up = () => {
      t.removeEventListener('pointermove', move); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up);
      const a = hist[0], b = hist[hist.length - 1], vel = ((b.y - a.y) / Math.max(1, b.t - a.t)) * 1000;
      (y.current! + project(vel)) > H() * 0.45 ? close(vel) : go(0, vel, 0.8);  // bounce only after a flick
    };
    t.addEventListener('pointermove', move); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  };

  const act = async (action: 'advance' | 'cancel' | 'momo') => {
    if (!shown) return;
    setBusy(action); setErr(null);
    const r = await fetch(`/api/app/orders/${shown.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(action === 'advance' ? { action, readyInMinutes: mins } : { action }) });
    const res = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) { setErr(res.error ?? 'Something went wrong'); return; }
    buzz(12);
    setDone(action === 'momo' ? `Payment request sent to ${shown.phone}` : action === 'cancel' ? 'Order cancelled'
      : shown.status === 'new' ? `Accepted · customer told ${mins} min` : shown.status === 'cooking' ? 'Customer told it\'s ready' : `Done. ${num(shown.total)} F added`);
    await onChanged();
    if (action !== 'momo') setTimeout(() => close(), 700);
  };

  const o = shown;
  return (<>
    <div className="scrim" ref={scrim} onClick={() => close()} />
    <div className="sheet" ref={el} role="dialog" aria-modal="true" aria-label={o ? `Order #${o.number}` : 'Order'}>
      <div className="grab" onPointerDown={onGrab}><i /></div>
      {o && <>
        <div className="head" onPointerDown={onGrab}>
          <span className={`pill ${o.status === 'new' ? 'orange' : 'green'}`}>{LABEL[o.status]}{o.paymentStatus === 'paid' ? ' · paid' : o.paymentStatus === 'requested' ? ' · MoMo requested' : ''}</span>
          <button className="close" onClick={() => close()} aria-label="Close">✕</button>
        </div>
        <div className="body">
          <h2 className="t-title">Order #{o.number}</h2>
          <p className="t-sub" style={{ marginTop: 2 }}>{o.customerName} · <a href={`tel:+${o.phoneRaw}`} style={{ color: 'inherit' }}>{o.phone}</a> · {minsAgo(o.createdAt) ? `${minsAgo(o.createdAt)} min ago` : 'just now'}</p>
          {(o.note || o.fulfilment === 'delivery') && <div className="bubble" style={{ marginTop: 14 }}>
            {o.fulfilment === 'delivery' && <div><b>Deliver to:</b> {o.address}</div>}{o.note && <div>{o.note}</div>}<small>from {o.customerName.split(' ')[0]}</small></div>}
          <div className="group" style={{ marginTop: 16 }}>
            {o.items.map((i, k) => (
              <div className="cell" key={k}><span style={{ width: 28, fontWeight: 600, color: 'var(--label2)' }}>{i.qty}×</span>
                <span className="grow"><b>{i.name}</b></span><span className="end num"><b>{num(i.qty * i.unitPrice)}</b></span></div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 4px 0' }}>
            <span className="t-sub">Total</span><b className="num" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-.04em' }}>{num(o.total)} F</b>
          </div>
          {o.memory.orders <= 1
            ? <p className="card t-sub" style={{ marginTop: 16, padding: '12px 16px' }}><b style={{ color: 'var(--label)' }}>New customer.</b> First order here; Taplist will remember what they like.</p>
            : <div className="memory" style={{ marginTop: 16 }}>
                <div><b>{ordinal(o.memory.orders)}</b>order here</div>
                <div><b>{o.memory.usual ?? '—'}</b>usually</div>
                <div><b>{o.memory.paysBy ?? '—'}</b>pays by</div>
              </div>}
          {o.status === 'new' && <div style={{ marginTop: 18 }}>
            <div className="t-caps" style={{ margin: '0 4px 8px' }}>Ready in</div>
            <div className="seg" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
              {[10, 20, 30, 45].map(m => <button key={m} onClick={() => setMins(m)} style={m === mins ? { background: 'var(--card)', boxShadow: '0 3px 8px rgba(0,0,0,.12)' } : undefined}>{m} min</button>)}
            </div>
          </div>}
          {err && <p className="error" style={{ margin: '14px 4px 0' }} role="alert">{err}</p>}
        </div>
        <div className="foot">
          {ACTION[o.status] && <button className={`btn block big${done ? ' done' : ''}`} disabled={!!busy} onClick={() => act('advance')}>
            {done ?? (busy === 'advance' ? 'One moment…' : o.status === 'new' ? `Accept · ready in ${mins} min` : o.status === 'cooking' ? 'Mark ready · tell customer' : o.paymentStatus === 'paid' ? 'Mark collected' : 'Collected · paid in cash')}
          </button>}
          {o.paymentStatus !== 'paid' && <button className="btn-plain" disabled={!!busy || o.paymentStatus === 'requested'} onClick={() => act('momo')}>
            {o.paymentStatus === 'requested' ? 'Waiting for Mobile Money…' : `Request ${num(o.total)} F by Mobile Money`}</button>}
          {o.status === 'new' && <button className="btn-plain" style={{ color: 'var(--red)', height: 36, fontSize: 15 }} disabled={!!busy} onClick={() => act('cancel')}>Can't do this order</button>}
        </div>
      </>}
    </div>
  </>);
}

/* ---------- new-order banner: a material that arrives, then leaves the way it came ---------- */
function Banner({ order: incoming, onTap, onGone }: { order: OrderView | null; onTap(o: OrderView): void; onGone(): void }) {
  const el = useRef<HTMLButtonElement>(null), s = useRef<Spring | null>(null), y = useRef(-160);
  const [order, setOrder] = useState<OrderView | null>(null);         // keeps its content while it slides away
  useEffect(() => { if (incoming) setOrder(incoming); }, [incoming]);
  const to = (v: number, then?: () => void) => {
    const vel = s.current?.velocity ?? 0; s.current?.stop();
    s.current = spring({ from: y.current, to: v, velocity: vel, damping: 0.82, response: 0.42, onUpdate: n => { y.current = n; if (el.current) el.current.style.transform = `translate(-50%,${n}%)`; }, onDone: then });
  };
  useEffect(() => {
    if (!incoming) return;
    to(0);
    const t = setTimeout(() => to(-160, onGone), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming?.id]);
  return (
    <button className="banner" ref={el} onClick={() => { if (order) { to(-160); onTap(order); } }} style={{ textAlign: 'left' }} aria-live="polite">
      <span className="ic">T</span>
      <span><b className="t-headline" style={{ fontSize: 15 }}>New order #{order?.number} · {order ? num(order.total) : ''} F</b>
        <span className="t-sub" style={{ display: 'block', fontSize: 14 }}>{order?.customerName}: {order?.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</span></span>
    </button>
  );
}
