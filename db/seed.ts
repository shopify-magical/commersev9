import { db } from '@/db'
import { tenants, users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

async function seed() {
  console.log('🌱 Starting database seeding...')

  // 1. Create default tenant (idempotent)
  const existingTenant = await db.select().from(tenants).where(eq(tenants.slug, 'default')).then(r => r[0])
  let tenant
  if (existingTenant) {
    tenant = existingTenant
    console.log(`🏢 Tenant already exists: ${tenant.name} (${tenant.id})`)
  } else {
    const [t] = await db.insert(tenants).values({
      name: 'Default Tenant',
      slug: 'default',
    }).returning()
    tenant = t
    console.log(`🏢 Tenant created: ${tenant.name} (${tenant.id})`)
  }

  // 2. Create admin user (idempotent)
  const existingAdmin = await db.select().from(users).where(eq(users.email, 'admin@company.com')).then(r => r[0])
  if (existingAdmin) {
    console.log(`👤 Admin user already exists: ${existingAdmin.name} (${existingAdmin.email})`)
  } else {
    const passwordHash = await bcrypt.hash('AdminSecurePass123!', SALT_ROUNDS)
    const [admin] = await db.insert(users).values({
      email: 'admin@company.com',
      password: passwordHash,
      name: 'System Admin',
      role: 'SUPER_ADMIN',
      country: 'TH',
      tenantId: tenant.id,
    }).returning()
    console.log(`👤 Admin user created: ${admin.name} (${admin.email})`)
  }

  console.log('✅ Seeding completed successfully.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err)
  process.exit(1)
})
