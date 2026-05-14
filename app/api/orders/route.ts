import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''
const JWT_SECRET = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : null

interface Order {
  id: string
  items: { id: string; name: string; price: number; qty: number }[]
  total: number
  currency: string
  paymentMethod: string
  status: string
  note: string
  createdAt: string
  paidAt?: string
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

async function fetchOrdersFromWorker(tenantId: string): Promise<Order[]> {
  if (!API_BASE) return []
  try {
    const res = await fetch(`${API_BASE}/api/orders?tenantId=${encodeURIComponent(tenantId)}`, {
      headers: { 'Content-Type': 'application/json', 'x-tenant-id': tenantId },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.orders || []
  } catch {
    return []
  }
}

export async function GET(request: Request) {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 })
  }
  const auth = await verifyAuth(request, JWT_SECRET)
  if (!auth.valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const orders = await fetchOrdersFromWorker(auth.tenantId!)
  const resp = NextResponse.json({ orders })
  resp.headers.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=15')
  return resp
}

export async function POST(request: Request) {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 })
  }
  const auth = await verifyAuth(request, JWT_SECRET)
  if (!auth.valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { total, currency, paymentMethod, note, items } = await request.json()
    if (total === undefined || !currency || !paymentMethod) {
      return NextResponse.json({ error: 'Missing required fields: total, currency, paymentMethod' }, { status: 400 })
    }

    const counter = Date.now() % 1000
    const id = `ORD-${Date.now().toString(36).toUpperCase()}-${counter}`

    const order = {
      id,
      items: items || [],
      total,
      currency,
      paymentMethod,
      note: note || '',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    }

    if (API_BASE) {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': auth.tenantId!,
          'x-user-id': auth.userId!,
        },
        body: JSON.stringify(order),
      })
      const data = await res.json()
      return NextResponse.json(data, { status: res.status })
    }

    return NextResponse.json({ success: true, order }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function PATCH(request: Request) {
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 })
  }
  const auth = await verifyAuth(request, JWT_SECRET)
  if (!auth.valid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { orderId, status } = await request.json()
    if (!orderId || !status) {
      return NextResponse.json({ error: 'Missing orderId or status' }, { status: 400 })
    }

    if (API_BASE) {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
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
    }

    return NextResponse.json({ error: 'API_BASE not configured' }, { status: 503 })
  } catch (e) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
