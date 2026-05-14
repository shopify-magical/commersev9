import { NextRequest } from 'next/server'

const GATEWAY = process.env.API_GATEWAY || ''

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { ppid, amount, acname } = body

  if (!ppid) return Response.json({ error: 'Missing PromptPay ID' }, { status: 400 })

  const res = await fetch(`${GATEWAY}/api/promptpay/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return Response.json(await res.json(), { status: res.status })
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const ppid = url.searchParams.get('ppid') || ''
  const amount = url.searchParams.get('amount') || ''
  const acname = url.searchParams.get('acname') || ''

  if (!ppid) {
    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }

  const qs = new URLSearchParams({ ppid, amount, acname })
  const res = await fetch(`${GATEWAY}/api/promptpay/qr-image?${qs}`)
  return new Response(res.body, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300' },
  })
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>PromptPay QR Generator — ASEAN Marketplace</title>
<style>
* { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; box-sizing: border-box; }
body { background: #f5f5f5; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
.card { background: white; border-radius: 16px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); padding: 32px; width: 100%; max-width: 420px; }
h1 { font-size: 22px; margin: 0 0 24px; color: #1a1a1a; text-align: center; }
label { display: block; font-size: 13px; font-weight: 600; color: #555; margin-bottom: 4px; }
input { width: 100%; padding: 10px 14px; border: 1px solid #ddd; border-radius: 8px; font-size: 15px; margin-bottom: 16px; }
input:focus { outline: none; border-color: #2D6A4F; box-shadow: 0 0 0 3px rgba(45,106,79,0.1); }
button { width: 100%; padding: 12px; background: #2D6A4F; color: white; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; }
button:hover { background: #40916C; }
#qr { text-align: center; margin-top: 20px; display: none; }
#qr img { max-width: 256px; border-radius: 8px; }
.hint { font-size: 12px; color: #888; margin-top: -12px; margin-bottom: 16px; }
</style>
</head>
<body>
<div class="card">
  <h1>PromptPay QR</h1>
  <p style="font-size:12px;color:#888;text-align:center;margin:-12px 0 20px">
    <a href="/">form</a> · <a href="/#generateqr">generate</a> ·
    <a href="https://asean-promptpay.aekbuffalo.workers.dev/#generateqr?ppid=0840871065&amount=1500">example prefill</a>
  </p>
  <form id="form">
    <label for="id">PromptPay ID</label>
    <input type="tel" id="id" placeholder="0840871065" required />
    <label for="amt">Amount (THB)</label>
    <input type="number" id="amt" min="0.01" step="0.01" placeholder="1500" />
    <div class="hint">Leave empty for static QR</div>
    <button type="submit">Generate QR</button>
  </form>
  <div id="qr"></div>
</div>
<script>
document.getElementById('form').addEventListener('submit', async e => {
  e.preventDefault()
  const ppid = document.getElementById('id').value.trim()
  const amount = document.getElementById('amt').value.trim()
  const hash = '#generateqr?ppid=' + encodeURIComponent(ppid) + (amount ? '&amount=' + encodeURIComponent(amount) : '')
  history.replaceState(null, '', hash)
  const qs = new URLSearchParams({ ppid })
  if (amount) qs.set('amount', amount)
  const res = await fetch('/api/promptpay/generate?' + qs.toString())
  if (!res.ok) { alert('Error: ' + (await res.text())); return }
  const svg = await res.text()
  document.getElementById('qr').innerHTML = '<img src="data:image/svg+xml;base64,' + btoa(svg) + '" alt="QR Code" />'
  document.getElementById('qr').style.display = 'block'
})
</script>
</body>
</html>`
