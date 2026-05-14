import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = `postgres://${process.env.PGUSER || 'asean'}:${process.env.PGPASSWORD || 'asean_secret'}@${process.env.PGHOST || 'localhost'}:${process.env.PGPORT || '5432'}/${process.env.PGDATABASE || 'asean_marketplace'}`

const client = postgres(connectionString, { prepare: false })
export const db = drizzle(client, { schema })
