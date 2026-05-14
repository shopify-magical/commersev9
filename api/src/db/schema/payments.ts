import { pgTable, text, timestamp, integer, real } from 'drizzle-orm/pg-core'
import { createId } from '../utils'

export const payments = pgTable('payments', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('THB'),
  method: text('method').notNull().default('promptpay'),
  note: text('note').default(''),
  ppId: text('ppId').default(''),
  status: text('status').notNull().default('pending'),
  country: text('country'),
  city: text('city'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  verified: integer('verified').default(0),
})
