import { pgTable, text, timestamp, foreignKey } from 'drizzle-orm/pg-core'
import { users } from './users'
import { createId } from '../utils'

export const passwordResets = pgTable('password_resets', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  userId: text('user_id').notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ columns: [table.userId], foreignColumns: [users.id] }),
])
