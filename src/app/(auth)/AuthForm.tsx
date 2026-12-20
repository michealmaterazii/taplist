'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import type { FormState } from './actions';

type Field = { name: string; label: string; type?: string; placeholder?: string; autoComplete?: string; inputMode?: 'tel' | 'text' };

export function AuthForm({ title, sub, fields, submit, action, alt, children }: {
  title: string; sub: string; fields: Field[]; submit: string;
  action: (s: FormState, f: FormData) => Promise<FormState>; alt: { text: string; href: string; link: string }; children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <main className="narrow">
      <div style={{ padding: '0 20px' }}>
        <Link href="/" className="logo"><i>T</i>Taplist</Link>
        <h1 className="t-large" style={{ marginTop: 28 }}>{title}</h1>
        <p className="t-sub" style={{ marginTop: 6 }}>{sub}</p>
      </div>
      <form action={formAction} style={{ marginTop: 24 }}>
        <div className="group inset">
          {fields.map(f => (
            <label className="field" key={f.name}><span>{f.label}</span>
              <input name={f.name} type={f.type ?? 'text'} placeholder={f.placeholder} autoComplete={f.autoComplete}
                inputMode={f.inputMode} defaultValue={state.fields?.[f.name]} required /></label>
          ))}
        </div>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <div className="inset" style={{ marginTop: 20 }}><button className="btn block big" disabled={pending}>{pending ? 'One moment…' : submit}</button></div>
      </form>
      {children}
      <p className="t-sub" style={{ textAlign: 'center', marginTop: 22 }}>{alt.text} <Link href={alt.href} style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}>{alt.link}</Link></p>
    </main>
  );
}
