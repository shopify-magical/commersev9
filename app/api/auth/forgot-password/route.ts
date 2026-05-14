import { NextResponse } from 'next/server'
import { db } from '@/db'
import { users, passwordResets } from '@/db/schema'
import { eq } from 'drizzle-orm'
import crypto from 'crypto'

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const user = await db.select().from(users).where(eq(users.email, email.toLowerCase())).then(r => r[0])

    if (user) {
      const token = crypto.randomBytes(32).toString('hex')
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000)

      await db.insert(passwordResets).values({
        userId: user.id,
        token,
        expiresAt,
      })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
