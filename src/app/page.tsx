import Link from 'next/link';
import { demoLoginAction } from './(auth)/demo';
import { LiveDemo } from '@/components/landing/LiveDemo';
import { Reveal } from '@/components/landing/Reveal';

const CHAT: { me?: boolean; t: string; time: string }[] = [
  { t: 'Good afternoon, do you have eru today?', time: '12:41' },
  { t: 'How much is the fish?', time: '12:42' },
  { me: true, t: 'Yes eru is there. Fish 5000', time: '12:49' },
  { t: '🎤 Voice note · 0:38', time: '12:50' },
  { t: 'Ok bring 2 eru and 3 soya. Malingo', time: '12:51' },
  { t: 'Where are you?? 40 minutes now', time: '13:33' },
  { t: 'I sent the money by MoMo', time: '13:35' },
  { me: true, t: 'Which money? Who is this?', time: '13:52' },
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="lnav">
        <div className="lwrap lnav-in">
          <Link href="/" className="logo"><i>T</i>Taplist</Link>
          <div className="lnav-links">
            <a href="#how">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a>
            <Link href="/login" className="btn-quiet">Log in</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="lwrap hero">
        <p className="eyebrow">For small businesses in Cameroon</p>
        <h1 className="display">Orders from WhatsApp, <span className="accent">organised.</span></h1>
        <p className="lead">Your customers already order by WhatsApp. Taplist gives them a shop link that takes ten seconds, and gives you one calm inbox where every order has a total, a status and a payment.</p>
        <div className="cta">
          <Link href="/signup" className="btn big">Create your shop, free</Link>
          <form action={demoLoginAction}><button className="btn-quiet big-quiet">Open the owner app</button></form>
        </div>
      </header>

      {/* Live demo */}
      <section className="lwrap demo" aria-label="Live demo">
        <Reveal><p className="demo-note"><span className="live-dot" />Live: this is the real app, not a video. Order on the left, watch it arrive on the right.</p></Reveal>
        <LiveDemo />
      </section>

      {/* Problem */}
      <section className="lwrap split" id="problem">
        <Reveal className="split-text">
          <p className="eyebrow">The problem</p>
          <h2 className="h2">Selling on WhatsApp works. Running orders on it doesn&apos;t.</h2>
          <p className="body">Prices asked ten times a day. Orders buried under voice notes. Mobile Money arriving with no name attached. At lunch rush, something is always forgotten, and the customer who waited forty minutes doesn&apos;t come back.</p>
        </Reveal>
        <Reveal delay={120} className="chat">
          <div className="chat-head"><span className="avatar" style={{ background: '#5e5ce6' }}>?</span><div><b>+237 6•• •• •• ••</b><span>last seen just now</span></div></div>
          <div className="chat-body">
            {CHAT.map((m, i) => <p key={i} className={m.me ? 'me' : ''}>{m.t}<small>{m.time}</small></p>)}
          </div>
        </Reveal>
      </section>

      {/* How it works */}
      <section className="lwrap" id="how">
        <Reveal><p className="eyebrow">How it works</p><h2 className="h2 narrow-h">Three steps. No app for your customers to install.</h2></Reveal>
        <ol className="steps">
          {[
            ['Add what you sell', 'Dishes, cuts, products, with prices and photos. Switch something off when it’s finished for the day.'],
            ['Share your link', 'Put your shop link in your WhatsApp status and replies. Customers tap, choose and send, for pick-up or delivery.'],
            ['Run your day from one screen', 'New orders arrive with a banner. Accept with a ready time, mark ready, get paid. The customer sees every step live.'],
          ].map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 90}><span className="stepn">{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="lwrap" id="features">
        <Reveal><p className="eyebrow">Features</p><h2 className="h2 narrow-h">Learn it in a minute. Run a business on it.</h2></Reveal>
        <div className="bento">
          <Reveal className="tile big-tile">
            <h3>One number, one next step.</h3>
            <p>The first screen answers the only question that matters at 1 pm: what needs me now? Money paid today on top, the oldest order first, one button to move it forward.</p>
            <div className="mini-today"><small>Paid today</small><b>109,500 F</b><span className="pill green">↑ 70% on last week</span></div>
          </Reveal>
          <Reveal className="tile" delay={80}>
            <h3>It remembers your regulars.</h3>
            <p>Every order shows how many times this customer has ordered, what they usually take and how they pay.</p>
            <div className="memory mini"><div><b>7th</b>order</div><div><b>Eru</b>usually</div><div><b>MoMo</b>pays by</div></div>
          </Reveal>
          <Reveal className="tile" delay={160}>
            <h3>Mobile Money, matched to the order.</h3>
            <p>Send a payment request in one tap. When it’s approved, the order is marked paid. No more “which money?”.</p>
          </Reveal>
          <Reveal className="tile" delay={80}>
            <h3>Live for the customer too.</h3>
            <p>A tracking page shows Sent, Accepted with a time, Ready and Collected, so nobody has to ask “where are you?”.</p>
          </Reveal>
          <Reveal className="tile" delay={160}>
            <h3>Fast on any phone.</h3>
            <p>About 100 kB to open a shop on 3G. No download, no account, light and dark mode, readable in the sun.</p>
          </Reveal>
        </div>
      </section>

      {/* Engineering */}
      <section className="lwrap split" id="engineering">
        <Reveal className="split-text">
          <p className="eyebrow">Under the hood</p>
          <h2 className="h2">Built like a product, not a mock-up.</h2>
          <p className="body">Next.js and TypeScript on Postgres. Prices are always taken from the server, never from the browser. Every owner query is scoped to their own shop. Status changes are atomic, so two people tapping at once can’t corrupt an order. Passwords are hashed, and sessions are random tokens stored only as hashes. The core is covered by automated tests that run against a real Postgres.</p>
        </Reveal>
        <Reveal delay={120} className="specs">
          {[['Next.js 15', 'App Router, server actions'], ['Postgres', 'Drizzle ORM, migrations'], ['Springs', 'Apple-style motion'], ['MTN MoMo', 'request-to-pay ready'], ['Tests', 'domain and integration'], ['Open source', 'on GitHub']].map(([a, b]) => (
            <div key={a}><b>{a}</b><span>{b}</span></div>
          ))}
        </Reveal>
      </section>

      {/* Pricing */}
      <section className="lwrap" id="pricing">
        <Reveal><p className="eyebrow">Pricing</p><h2 className="h2 narrow-h">Free to start. Pay when it’s paying you.</h2></Reveal>
        <div className="plans">
          <Reveal className="plan">
            <h3>Starter</h3><p className="price">0 F</p><p className="per">forever</p>
            <ul><li>Your shop link and menu</li><li>Up to 50 orders a month</li><li>Live tracking for customers</li><li>Cash and Mobile Money requests</li></ul>
            <Link href="/signup" className="btn block">Create your shop</Link>
          </Reveal>
          <Reveal className="plan pro" delay={100}>
            <h3>Pro</h3><p className="price">3,000 F</p><p className="per">a month</p>
            <ul><li>Unlimited orders</li><li>Customer memory and weekly numbers</li><li>Several staff phones</li><li>Priority help on WhatsApp</li></ul>
            <Link href="/signup" className="btn block">Start free, upgrade later</Link>
          </Reveal>
        </div>
        <p className="t-foot center">Planned pricing for the launch in Buea. Mobile Money fees are the operator’s, not ours.</p>
      </section>

      {/* Final call */}
      <section className="lwrap final">
        <Reveal>
          <h2 className="display small-display">Your shop, organised by lunchtime.</h2>
          <div className="cta center-cta">
            <Link href="/signup" className="btn big">Create your shop, free</Link>
            <Link href="/s/molyko-kitchen" className="btn-quiet big-quiet">Order from the demo shop</Link>
          </div>
        </Reveal>
      </section>

      <footer className="lwrap lfoot">
        <span className="logo"><i>T</i>Taplist</span>
        <span className="t-foot">Made in Buea by <a href="https://github.com/michealmaterazii">materazii Micheal</a> · <a href="https://github.com/michealmaterazii/taplist">Source on GitHub</a></span>
      </footer>
    </main>
  );
}
