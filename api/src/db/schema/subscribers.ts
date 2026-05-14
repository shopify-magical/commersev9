import { pgTable, text, timestamp, serial, boolean } from 'drizzle-orm/pg-core'

export const subscribers = pgTable('subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').default(''),
  source: text('source').default('marketplace'),
  metadata: text('metadata').default('{}'),
  subscribedAt: timestamp('subscribed_at', { withTimezone: true }).notNull().defaultNow(),
  confirmed: boolean('confirmed').default(false),
  unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true }),
})
