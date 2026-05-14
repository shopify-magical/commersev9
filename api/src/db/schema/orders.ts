import { pgTable, text, timestamp, foreignKey, real } from 'drizzle-orm/pg-core'
import { createId } from '../utils'
import { payments } from './payments'

export const orders = pgTable('orders', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  paymentId: text('payment_id'),
  vendorId: text('vendor_id').default(''),
  items: text('items').default('[]'),
  total: real('total').notNull(),
  currency: text('currency').notNull().default('THB'),
  customerName: text('customer_name').default(''),
  customerEmail: text('customer_email').default(''),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
}, (table) => [
  foreignKey({ columns: [table.paymentId], foreignColumns: [payments.id] }),
])
