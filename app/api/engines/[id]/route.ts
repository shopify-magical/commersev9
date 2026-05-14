import { NextRequest, NextResponse } from 'next/server'
import { getEngine, updateEngine, deleteEngine, setEngineStatus, deployEngine, addMetric } from '@/lib/engines/store'
import { hasPermission, type Role } from '@/lib/rbac/permissions'
import { cookies } from 'next/headers'

type CookieStore = Awaited<ReturnType<typeof cookies>>

function getUser(cookieStore: CookieStore): { id: string; role: string } | null {
  const token = cookieStore.get('auth_token')?.value
  if (!token) return null
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
    return { id: payload.sub || payload.id, role: payload.role || 'operator' }
  } catch { return null }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const engine = getEngine(id)
  if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
  return NextResponse.json({ success: true, engine })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const user = getUser(cookieStore)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(user.role as Role, 'update', 'engines')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const body = await request.json()
  const engine = updateEngine(id, body)
  if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
  return NextResponse.json({ success: true, engine })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const user = getUser(cookieStore)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(user.role as Role, 'update', 'engines')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const deleted = deleteEngine(id)
  if (!deleted) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
  return NextResponse.json({ success: true })
}
