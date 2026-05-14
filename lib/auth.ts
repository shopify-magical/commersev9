import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { db } from '@/db'
import { users } from '@/db/schema'
import { eq } from 'drizzle-orm'

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-dev-secret-change-in-production')
const SALT_ROUNDS = 12
const TOKEN_EXPIRY = '7d'
const REMEMBER_EXPIRY = '30d'

export interface AuthUser {
  userId: string
  email: string
  role: string
  country: string
  tenantId: string | null
  name: string
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function signToken(user: AuthUser, rememberMe = false): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? REMEMBER_EXPIRY : TOKEN_EXPIRY)
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as AuthUser
  } catch {
    return null
  }
}

export async function authenticateUser(email: string, password: string): Promise<{ user: AuthUser; token: string } | { error: string }> {
  const user = await db.select().from(users).where(eq(users.email, email.toLowerCase())).then(r => r[0])
  if (!user) return { error: 'Invalid email or password' }

  const valid = await verifyPassword(password, user.password)
  if (!valid) return { error: 'Invalid email or password' }

  const authUser: AuthUser = {
    userId: user.id,
    email: user.email,
    role: user.role,
    country: user.country,
    tenantId: user.tenantId,
    name: user.name,
  }

  const token = await signToken(authUser)
  return { user: authUser, token }
}

export async function registerUser(data: {
  email: string
  password: string
  name: string
  phone?: string
  country?: string
  role?: string
  tenantId?: string
}): Promise<{ user: AuthUser; token: string } | { error: string }> {
  const existing = await db.select().from(users).where(eq(users.email, data.email.toLowerCase())).then(r => r[0])
  if (existing) return { error: 'Email already registered' }

  const hashed = await hashPassword(data.password)

  const [user] = await db.insert(users).values({
    email: data.email.toLowerCase(),
    password: hashed,
    name: data.name,
    phone: data.phone || null,
    country: data.country || 'TH',
    role: data.role || 'CUSTOMER',
    tenantId: data.tenantId || null,
  }).returning()

  const authUser: AuthUser = {
    userId: user.id,
    email: user.email,
    role: user.role,
    country: user.country,
    tenantId: user.tenantId,
    name: user.name,
  }

  const token = await signToken(authUser)
  return { user: authUser, token }
}
