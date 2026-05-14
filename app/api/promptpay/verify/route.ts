import { NextRequest } from 'next/server'

const GATEWAY = process.env.API_GATEWAY || ''

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { payload } = body

  if (!payload) return Response.json({ success: false, verified: false }, { status: 400 })

  const res = await fetch(`${GATEWAY}/api/promptpay/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload }),
  })
  return Response.json(await res.json(), { status: res.status })
}
