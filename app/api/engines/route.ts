import { NextRequest, NextResponse } from 'next/server'
import { createEngine, getEngines, getEngine, updateEngine, deleteEngine, setEngineStatus, deployEngine } from '@/lib/engines/store'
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

export async function GET() {
  const engines = getEngines()
  const resp = NextResponse.json({ success: true, count: engines.length, engines })
  resp.headers.set('Cache-Control', 'private, no-cache')
  return resp
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const user = getUser(cookieStore)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(user.role as Role, 'create', 'engines')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  try {
    const body = await request.json()
    const engine = createEngine(body, user.id)
    return NextResponse.json({ success: true, engine }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
