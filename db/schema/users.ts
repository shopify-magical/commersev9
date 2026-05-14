import { pgTable, text, timestamp, foreignKey } from 'drizzle-orm/pg-core'
import { tenants } from './tenants'
import { createId } from '../utils'

export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  role: text('role').notNull().default('CUSTOMER'),
  country: text('country').notNull().default('TH'),
  tenantId: text('tenant_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ columns: [table.tenantId], foreignColumns: [tenants.id] }),
])
