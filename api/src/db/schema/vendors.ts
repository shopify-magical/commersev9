import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { createId } from '../utils'

export const vendors = pgTable('vendors', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  description: text('description').default(''),
  ownerId: text('owner_id').default(''),
  domain: text('domain').default(''),
  apiKey: text('api_key').default(''),
  config: text('config').default('{}'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
