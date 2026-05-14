import { NextResponse } from 'next/server'

const GATEWAY = process.env.API_GATEWAY || ''

export async function GET() {
  let data: unknown
  let status = 200
  if (GATEWAY) {
    const res = await fetch(`${GATEWAY}/api/security/metrics`)
    data = await res.json()
    status = res.status
  } else {
    data = { totalEvents: 0, threatsDetected: 0, alertsGenerated: 0, uptimeMinutes: 0 }
  }
  const resp = NextResponse.json(data, { status })
  resp.headers.set('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=5')
  return resp
}
