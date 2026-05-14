import { NextRequest, NextResponse } from 'next/server'
import { getEngine, setEngineStatus, deployEngine } from '@/lib/engines/store'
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

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const user = getUser(cookieStore)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasPermission(user.role as Role, 'deploy', 'engines')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { id } = await params
  const { action } = await request.json()

  switch (action) {
    case 'deploy': {
      const engine = deployEngine(id, user.id)
      if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
      return NextResponse.json({ success: true, engine })
    }
    case 'start': {
      const engine = setEngineStatus(id, 'running')
      if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
      return NextResponse.json({ success: true, engine })
    }
    case 'stop': {
      const engine = setEngineStatus(id, 'stopped')
      if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
      return NextResponse.json({ success: true, engine })
    }
    case 'restart': {
      let engine = setEngineStatus(id, 'stopped')
      if (!engine) return NextResponse.json({ error: 'Engine not found' }, { status: 404 })
      engine = setEngineStatus(id, 'running')
      return NextResponse.json({ success: true, engine })
    }
    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  }
}
