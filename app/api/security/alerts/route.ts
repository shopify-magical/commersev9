import { NextResponse } from 'next/server'

const GATEWAY = process.env.API_GATEWAY || ''

export async function GET(request: Request) {
  let data: unknown
  let status = 200
  if (GATEWAY) {
    const res = await fetch(`${GATEWAY}/api/security/alerts${new URL(request.url).search}`)
    data = await res.json()
    status = res.status
  } else {
    data = []
  }
  const resp = NextResponse.json(data, { status })
  resp.headers.set('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=5')
  return resp
}

export async function DELETE() {
  if (GATEWAY) {
    await fetch(`${GATEWAY}/api/security/alerts`, { method: 'DELETE' })
  }
  return NextResponse.json({ success: true })
}
