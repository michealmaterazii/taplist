import { pgTable, uuid, text, integer, boolean, timestamp, uniqueIndex, index, pgEnum } from 'drizzle-orm/pg-core';

export const orderStatus = pgEnum('order_status', ['new', 'cooking', 'ready', 'done', 'cancelled']);
export const paymentStatus = pgEnum('payment_status', ['unpaid', 'requested', 'paid', 'failed']);
export const fulfilment = pgEnum('fulfilment', ['pickup', 'delivery']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: text('phone').notNull(),                 // normalised: 2376XXXXXXXX
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('users_phone_idx').on(t.phone)]);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),                    // sha256 of the cookie token, never the token itself
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const shops = pgTable('shops', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  whatsapp: text('whatsapp').notNull(),           // normalised phone
  area: text('area').notNull().default('Buea'),
  about: text('about').notNull().default(''),
  coverUrl: text('cover_url'),
  prepMinutes: integer('prep_minutes').notNull().default(20),
  isOpen: boolean('is_open').notNull().default(true),
  delivery: boolean('delivery').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('shops_slug_idx').on(t.slug), index('shops_owner_idx').on(t.ownerId)]);

export const menuItems = pgTable('menu_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  shopId: uuid('shop_id').notNull().references(() => shops.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  note: text('note').notNull().default(''),
  price: integer('price').notNull(),              // FCFA, whole francs
  imageUrl: text('image_url'),
  category: text('category').notNull().default('Menu'),
  position: integer('position').notNull().default(0),
  available: boolean('available').notNull().default(true),
}, t => [index('menu_shop_idx').on(t.shopId)]);

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  shopId: uuid('shop_id').notNull().references(() => shops.id, { onDelete: 'cascade' }),
  number: integer('number').notNull(),            // per shop: #1, #2, ...
  publicToken: text('public_token').notNull(),    // lets the customer follow their order without an account
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  fulfilment: fulfilment('fulfilment').notNull().default('pickup'),
  address: text('address').notNull().default(''),
  note: text('note').notNull().default(''),
  status: orderStatus('status').notNull().default('new'),
  total: integer('total').notNull(),
  paymentStatus: paymentStatus('payment_status').notNull().default('unpaid'),
  paidWith: text('paid_with'),                    // 'momo' | 'cash'
  readyInMinutes: integer('ready_in_minutes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  readyAt: timestamp('ready_at', { withTimezone: true }),
  doneAt: timestamp('done_at', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
}, t => [
  uniqueIndex('orders_shop_number_idx').on(t.shopId, t.number),
  index('orders_shop_created_idx').on(t.shopId, t.createdAt),
  index('orders_customer_idx').on(t.shopId, t.customerPhone),
]);

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  menuItemId: uuid('menu_item_id').references(() => menuItems.id, { onDelete: 'set null' }),
  name: text('name').notNull(),                   // copied at order time, so later menu edits never rewrite history
  unitPrice: integer('unit_price').notNull(),
  qty: integer('qty').notNull(),
}, t => [index('order_items_order_idx').on(t.orderId)]);

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),           // 'sandbox' | 'mtn'
  reference: text('reference').notNull(),         // provider's id for the request
  amount: integer('amount').notNull(),
  phone: text('phone').notNull(),
  status: text('status').notNull().default('pending'), // pending | successful | failed
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex('payments_reference_idx').on(t.reference), index('payments_order_idx').on(t.orderId)]);

export type User = typeof users.$inferSelect;
export type Shop = typeof shops.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payment = typeof payments.$inferSelect;
