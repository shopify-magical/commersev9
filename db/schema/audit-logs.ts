import { pgTable, text, timestamp, foreignKey } from 'drizzle-orm/pg-core'
import { users } from './users'
import { createId } from '../utils'

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  userId: text('user_id').notNull(),
  action: text('action').notNull(),
  resource: text('resource').notNull(),
  details: text('details'),
  ip: text('ip'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ columns: [table.userId], foreignColumns: [users.id] }),
])
