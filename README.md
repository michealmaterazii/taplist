# Taplist

**Orders from WhatsApp, organised.** A shop link customers order from in seconds, and a live inbox where every order has a total, a status and a Mobile Money payment. Built for small businesses in Cameroon, where selling already happens on WhatsApp.

A portfolio project by materazii Micheal (Buea).

## What it does
- **Shop link** (`/s/your-shop`): menu with photos, basket, pick-up or delivery, no account needed. The order is saved and can also be sent to the shop on WhatsApp, with a tracking link.
- **Live tracking** for the customer: Sent → Accepted (with a ready time) → Ready → Collected, updating by itself.
- **Owner inbox** (`/app`): paid today, today's orders, New / Cooking / Ready, a new-order banner, and one primary action per order.
- **Customer memory**: how many times someone has ordered, what they usually take, how they pay.
- **Mobile Money**: request-to-pay behind one interface. A sandbox provider simulates approval; an MTN MoMo Collections provider is wired for real credentials.
- **Menu editor** and **shop settings**: prices, sections, "finished for today" switches, open/closed, delivery on or off.
- **Demo**: "Try the owner app" logs anyone into a demo shop with a believable week of orders.

## Design
Follows Apple's Human Interface principles translated to the web: grouped inset lists, one accent colour, translucent bars over scrolling content, large titles that hand over to a compact bar, size-specific letter spacing, light and dark mode, reduced motion and reduced transparency. Everything you touch moves on springs (damping ratio + response, as in WWDC's *Designing Fluid Interfaces*): the order sheet tracks your finger 1:1, can be flicked away with momentum, resists softly past its edge, and can be caught mid-flight.

## Engineering
- **Next.js 15** (App Router, server actions, route handlers), **TypeScript**, **Drizzle ORM**.
- **Postgres** in production (Supabase or Neon via `DATABASE_URL`); **PGlite** (Postgres in WASM) locally and in tests, so the same SQL and migrations run everywhere with nothing to install.
- Prices are always taken from the database, never from the browser. Order numbers are per shop, guarded by a unique index. Status changes are compare-and-set, so two people tapping at once can't corrupt an order. Every owner query is scoped to the owner's shop.
- Sessions: random 256-bit tokens in an httpOnly cookie, only their SHA-256 stored; passwords hashed with bcrypt.
- Small per-IP limit on public order creation.

## Run it
```bash
npm install
npm run dev          # applies migrations, then starts on http://localhost:3000
npm run db:seed      # demo shop at /s/molyko-kitchen
npm test             # unit + integration tests against an in-memory Postgres
```
Copy `.env.example` to `.env.local` to change settings.

## Deploy (Vercel + Supabase)
1. Create a Supabase project in Europe (this one runs in **West EU, Ireland**). The app runs next to it in Vercel's Dublin region (`dub1`, set in `vercel.json`); keep the two in the same place.
2. In Supabase, **Connect → Transaction pooler**: copy the URI (port 6543) and put your database password in it.
3. Import this repo on Vercel and add the environment variables `DATABASE_URL` (that URI) and `PAYMENTS_PROVIDER=sandbox`. Optional: `APP_URL` once you know the site address.
4. Vercel runs `vercel-build`, which applies the migrations, then builds.
5. The demo shop creates itself on its first visit (`/s/molyko-kitchen` or "Open the owner app").

Photos in the demo shop are from the Molyko Kitchen concept site (credited there).
