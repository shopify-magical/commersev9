import { pgTable, text, timestamp, real, integer, boolean } from 'drizzle-orm/pg-core'

export const products = pgTable('products', {
  id: text('id').primaryKey().notNull(),
  vendorId: text('vendor_id').notNull().default('marketplace'),
  name: text('name').notNull(),
  description: text('description').default(''),
  price: real('price').notNull().default(0),
  currency: text('currency').notNull().default('THB'),
  category: text('category').default(''),
  subCategory: text('sub_category').default(''),
  tags: text('tags').default('[]'),
  status: text('status').default('active'),
  certified: boolean('certified').default(false),
  image: text('image').default(''),
  attributes: text('attributes').default('{}'),
  stock: integer('stock').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})
