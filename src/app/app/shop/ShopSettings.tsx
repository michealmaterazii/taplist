'use client';
import { useActionState, useState, useTransition } from 'react';
import { saveShopAction, setOpenAction } from './actions';
import { buzz } from '@/lib/spring';

type S = { name: string; area: string; about: string; prepMinutes: number; delivery: boolean; isOpen: boolean };

export function ShopSettings({ link, shop }: { link: string; shop: S }) {
  const [open, setOpen] = useState(shop.isOpen);
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();
  const [state, action, pending] = useActionState(saveShopAction, {});
  const share = `Order from ${shop.name} here, and follow your order live: ${link}`;
  return (<>
    <section className="card inset" style={{ marginTop: 12 }}>
      <div className="t-sub">Your shop link</div>
      <div style={{ fontWeight: 600, fontSize: 17, letterSpacing: '-.015em', wordBreak: 'break-all', marginTop: 2 }}>{link.replace(/^https?:\/\//, '')}</div>
      <a className="btn block" style={{ marginTop: 14, background: '#25d366', color: '#05301a' }} href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
        <button className="btn-quiet" onClick={async () => { await navigator.clipboard?.writeText(link); setCopied(true); buzz(8); setTimeout(() => setCopied(false), 1500); }}>{copied ? 'Copied ✓' : 'Copy'}</button>
        <a className="btn-quiet" href={link} target="_blank" rel="noopener">View</a>
      </div>
      <p className="t-foot" style={{ marginTop: 10 }}>Tip: put it in your WhatsApp status and your WhatsApp Business "catalogue" link.</p>
    </section>

    <div className="group inset" style={{ marginTop: 18 }}>
      <label className="cell"><span className="grow"><b>Taking orders</b><span>{open ? 'Customers can order now' : 'Customers see "Closed right now"'}</span></span>
        <input type="checkbox" role="switch" checked={open} onChange={e => { setOpen(e.target.checked); buzz(6); start(() => setOpenAction(e.target.checked)); }} className="switch" /></label>
    </div>

    <form action={action}>
      <h2 className="t-caps section-head">Details</h2>
      <div className="group inset">
        <label className="field"><span>Shop name</span><input name="name" defaultValue={shop.name} required /></label>
        <label className="field"><span>Area</span><input name="area" defaultValue={shop.area} /></label>
        <label className="field"><span>One line about you</span><input name="about" defaultValue={shop.about} maxLength={200} placeholder="Home cooking, two minutes from the UB gate" /></label>
        <label className="field"><span>Usual time to prepare (minutes)</span><input name="prepMinutes" inputMode="numeric" defaultValue={shop.prepMinutes} /></label>
        <label className="cell"><span className="grow"><b>Delivery</b><span>Let customers ask for delivery</span></span><input type="checkbox" name="delivery" defaultChecked={shop.delivery} className="switch" role="switch" /></label>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="inset" style={{ marginTop: 12 }}><button className="btn block" disabled={pending}>{pending ? 'Saving…' : state.ok ? 'Saved ✓' : 'Save details'}</button></div>
    </form>
  </>);
}
