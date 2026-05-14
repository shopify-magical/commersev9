import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''
const JWT_SECRET = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : null

interface Order {
  id: string
  status: string
  paidAt?: string
  [key: string]: unknown
}

async function verifyAuth(request: Request, secret: Uint8Array): Promise<{ valid: boolean; tenantId?: string; userId?: string }> {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return { valid: false }
  try {
    const { payload } = await jwtVerify(token, secret)
    return {
      valid: true,
      tenantId: (payload as any).tenantId,
      userId: (payload as any).userId,
    }
  } catch {
    return { valid: false }
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 })
  }
  const auth = await verifyAuth(request, JWT_SECRET)
  if (!auth.valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const { status } = await request.json()
  if (!status) {
    return NextResponse.json({ error: 'Missing status' }, { status: 400 })
  }

  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': auth.tenantId!,
          'x-user-id': auth.userId!,
        },
        body: JSON.stringify({ status }),
      })
      const data = await res.json()
      return NextResponse.json(data, { status: res.status })
    } catch {
      return NextResponse.json({ error: 'Upstream delivery failed' }, { status: 503 })
    }
  }

  return NextResponse.json({ error: 'API_BASE not configured' }, { status: 503 })
}
