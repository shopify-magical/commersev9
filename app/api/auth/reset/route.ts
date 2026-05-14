import { NextRequest } from 'next/server'
import { db } from '@/db'
import { users, passwordResets } from '@/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import { hashPassword } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    if (!email) {
      return Response.json({ error: 'Email is required' }, { status: 400 })
    }
    return Response.json({ message: 'If the email exists, a reset link has been sent.' })
  } catch {
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { token, newPassword } = await request.json()
    if (!token || !newPassword || newPassword.length < 6) {
      return Response.json({ error: 'Invalid token or password too short' }, { status: 400 })
    }

    const reset = await db
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.token, token),
          gt(passwordResets.expiresAt, new Date()),
        ),
      )
      .then(r => r[0])

    if (!reset) {
      return Response.json({ error: 'Invalid or expired token' }, { status: 400 })
    }

    const hashed = await hashPassword(newPassword)

    await db.update(users).set({ password: hashed }).where(eq(users.id, reset.userId))

    await db.delete(passwordResets).where(eq(passwordResets.id, reset.id))

    return Response.json({ message: 'Password has been reset successfully' })
  } catch {
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}
