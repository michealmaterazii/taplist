import Link from 'next/link';
import { demoLoginAction } from './(auth)/demo';

export default function Home() {
  return (
    <main style={{ maxWidth: 1080, margin: '0 auto', padding: '28px 20px 80px' }}>
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link href="/" className="logo"><i>T</i>Taplist</Link>
        <Link href="/login" className="btn-quiet">Log in</Link>
      </nav>

      <section style={{ padding: '72px 0 40px', maxWidth: 760 }}>
        <h1 style={{ fontSize: 'clamp(44px,7vw,76px)', fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1.02 }}>
          Orders from WhatsApp, <span style={{ color: 'var(--accent)' }}>organised.</span>
        </h1>
        <p style={{ fontSize: 21, color: 'var(--label2)', letterSpacing: '-.015em', lineHeight: 1.45, marginTop: 20, maxWidth: 600 }}>
          A shop link your customers order from in seconds, and one inbox where every order has a total, a status and a Mobile Money payment. Made for small businesses in Cameroon.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 30, flexWrap: 'wrap' }}>
          <Link href="/signup" className="btn big">Create your shop, free</Link>
          <form action={demoLoginAction}><button className="btn-quiet" style={{ height: 54, padding: '0 20px', fontSize: 17 }}>Try the owner app</button></form>
        </div>
        <p className="t-foot" style={{ marginTop: 14 }}>Or order as a customer from the demo shop: <Link href="/s/molyko-kitchen" style={{ color: 'var(--accent)', fontWeight: 600 }}>taplist / molyko-kitchen</Link></p>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14, marginTop: 20 }}>
        {[
          ['Every chat becomes an order', 'Customers tap what they want. You get one clean order with items, total, delivery address and their note, not twenty messages.'],
          ['One number, one next step', 'Paid today, and what needs you now. Accept, mark ready, mark collected: the customer sees each step live.'],
          ['Mobile Money built in', 'Send a payment request in one tap. Taplist records it the moment the money arrives, and remembers how each regular likes to pay.'],
        ].map(([t, d]) => (
          <article key={t} className="card"><h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-.02em' }}>{t}</h2><p className="t-sub" style={{ marginTop: 8, lineHeight: 1.5 }}>{d}</p></article>
        ))}
      </section>
      <p className="t-foot" style={{ marginTop: 48, textAlign: 'center' }}>Taplist · a portfolio project by <a href="https://github.com/michealmaterazii">materazii Micheal</a>, Buea</p>
    </main>
  );
}
