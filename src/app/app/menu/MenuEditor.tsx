'use client';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { removeItemAction, saveItemAction, toggleItemAction, type ItemState } from './actions';
import { num } from '@/lib/money';

type Item = { id: string; name: string; note: string; price: number; category: string; imageUrl: string; available: boolean };

export function MenuEditor({ items }: { items: Item[] }) {
  const [editing, setEditing] = useState<Item | 'new' | null>(items.length ? null : 'new');
  const [, start] = useTransition();
  const cats = [...new Set(items.map(i => i.category))];
  return (<>
    {cats.map(c => (
      <section key={c}>
        <h2 className="t-caps section-head">{c}</h2>
        <div className="group inset">
          {items.filter(i => i.category === c).map(i => (
            <div className="cell" key={i.id}>
              <button className="grow" style={{ textAlign: 'left' }} onClick={() => setEditing(i)}>
                <b style={{ display: 'block', fontWeight: 600 }}>{i.name}</b>
                <span className="t-sub num" style={{ display: 'block' }}>{num(i.price)} F{i.available ? '' : ' · finished today'}</span>
              </button>
              <label style={{ display: 'flex', alignItems: 'center' }}>
                <input type="checkbox" role="switch" checked={i.available} onChange={e => start(() => toggleItemAction(i.id, e.target.checked))}
                  className="switch" aria-label={`${i.name} available today`} />
              </label>
            </div>
          ))}
        </div>
      </section>
    ))}
    {items.length > 0 && <p className="section-foot">Switch a dish off when it's finished for the day; customers see "Finished for today".</p>}
    <div className="inset" style={{ marginTop: 18 }}><button className="btn block" onClick={() => setEditing('new')}>Add a dish or product</button></div>
    {editing && <ItemForm key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? null : editing} cats={cats} onDone={() => setEditing(null)} />}
  </>);
}

function ItemForm({ item, cats, onDone }: { item: Item | null; cats: string[]; onDone(): void }) {
  const [state, action, pending] = useActionState<ItemState, FormData>(saveItemAction, {});
  const first = useRef(state.ok);
  const [, start] = useTransition();
  useEffect(() => { if (state.ok && state.ok !== first.current) onDone(); }, [state.ok, onDone]);
  return (
    <form action={action} className="inset" style={{ marginTop: 18 }}>
      <h2 className="t-caps" style={{ margin: '0 16px 7px' }}>{item ? 'Edit' : 'New item'}</h2>
      <input type="hidden" name="id" value={item?.id ?? ''} />
      <div className="group">
        <label className="field"><span>Name</span><input name="name" defaultValue={item?.name} placeholder="Eru and water fufu" required autoFocus={!item} /></label>
        <label className="field"><span>Price in F</span><input name="price" inputMode="numeric" defaultValue={item?.price} placeholder="2000" required /></label>
        <label className="field"><span>Short description</span><input name="note" defaultValue={item?.note} placeholder="okok leaves, waterleaf" /></label>
        <label className="field"><span>Section</span><input name="category" list="cats" defaultValue={item?.category ?? cats[0] ?? 'Menu'} /></label>
        <label className="field"><span>Photo link (optional)</span><input name="imageUrl" type="url" defaultValue={item?.imageUrl} placeholder="https://…" /></label>
      </div>
      <datalist id="cats">{cats.map(c => <option key={c} value={c} />)}</datalist>
      {state.error && <p className="error" style={{ margin: '8px 16px 0' }} role="alert">{state.error}</p>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" className="btn-quiet" onClick={onDone}>Cancel</button>
        <button className="btn" style={{ flex: 1 }} disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
      </div>
      {item && <button type="button" className="btn-plain" style={{ color: 'var(--red)', marginTop: 4 }} onClick={() => { if (confirm(`Remove ${item.name} from the menu?`)) start(async () => { await removeItemAction(item.id); onDone(); }); }}>Remove from menu</button>}
    </form>
  );
}
