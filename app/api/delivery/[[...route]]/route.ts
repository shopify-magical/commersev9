import { NextRequest, NextResponse } from 'next/server'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''

export async function GET(request: NextRequest) {
  return proxy(request)
}

export async function POST(request: NextRequest) {
  return proxy(request)
}

export async function PATCH(request: NextRequest) {
  return proxy(request)
}

async function proxy(request: NextRequest) {
  if (!API_BASE) {
    return NextResponse.json({ error: 'API URL not configured' }, { status: 502 })
  }

  try {
    const url = new URL(request.url)
    const path = url.pathname.replace('/api/delivery', '') || '/carriers'
    const qs = url.searchParams.toString()
    const target = `${API_BASE}/api/delivery${path}${qs ? `?${qs}` : ''}`

    const res = await fetch(target, {
      method: request.method,
      headers: {
        'Content-Type': 'application/json',
        ...(request.method === 'GET' ? {} : { 'Authorization': request.headers.get('Authorization') || '' }),
      },
      body: request.method === 'GET' ? undefined : await request.text(),
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Delivery proxy error'
    return NextResponse.json({ error: msg }, { status: 502 })
  }
}
