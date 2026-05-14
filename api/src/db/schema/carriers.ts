import { pgTable, text, timestamp, boolean } from 'drizzle-orm/pg-core'
import { createId } from '../utils'

export const carriers = pgTable('carriers', {
  id: text('id').primaryKey().$defaultFn(createId).notNull(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  type: text('type').notNull().default('courier'),
  logo: text('logo').default(''),
  countries: text('countries').array(),
  supportedServices: text('supported_services').default('[]'),
  config: text('config').default('{}'),
  active: boolean('active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
