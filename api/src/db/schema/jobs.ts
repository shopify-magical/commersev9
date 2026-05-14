import { pgTable, text, timestamp, serial, boolean } from 'drizzle-orm/pg-core'

export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  company: text('company'),
  location: text('location'),
  salaryRange: text('salary_range'),
  jobType: text('job_type'),
  sourceUrl: text('source_url').unique(),
  sourceName: text('source_name'),
  category: text('category'),
  countryCode: text('country_code'),
  postedDate: timestamp('posted_date'),
  scrapedAt: timestamp('scraped_at').defaultNow(),
  isActive: boolean('is_active').default(true),
  metadata: text('metadata'),
})
