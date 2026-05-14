import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const upgrade = request.headers.get('upgrade')?.toLowerCase()
  if (upgrade !== 'websocket') {
    return NextResponse.json({ error: 'WebSocket upgrade required' }, { status: 426 })
  }

  const { searchParams } = new URL(request.url)
  const engineId = searchParams.get('engineId')

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      const data = JSON.stringify({
        type: 'connected',
        payload: { engineId, timestamp: new Date().toISOString(), status: 'live' },
      })
      controller.enqueue(encoder.encode(`data: ${data}\n\n`))

      const interval = setInterval(() => {
        const metric = {
          type: 'metric',
          payload: {
            timestamp: new Date().toISOString(),
            cpu: Math.random() * 100,
            memory: Math.random() * 512,
            requestsPerMin: Math.floor(Math.random() * 1000),
            avgLatencyMs: Math.floor(Math.random() * 500),
          },
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(metric)}\n\n`))
      }, 3000)

      request.signal.addEventListener('abort', () => {
        clearInterval(interval)
        controller.close()
      })
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
