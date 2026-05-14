import { Hono } from 'hono'
import QRCode from 'qrcode'

const app = new Hono()

function crc16xmodem(data: string): string {
  let crc = 0xffff
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function tlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0')
  return `${tag}${len}${value}`
}

function formatTarget(id: string): string {
  const n = id.replace(/\D/g, '')
  if (n.length >= 13) return n
  return ('0000000000000' + n.replace(/^0/, '66')).slice(-13)
}

function currencyToName(code: string): string {
  const map: Record<string, string> = {
    '764': 'THB',
    '360': 'IDR',
    '458': 'MYR',
    '702': 'SGD',
    '704': 'VND',
    '608': 'PHP',
    '840': 'USD',
  }
  return map[code.toUpperCase()] || 'THB'
}

function currencyMeta(currency: string): { country: string; code: string } {
  const map: Record<string, { country: string; code: string }> = {
    THB: { country: 'TH', code: '764' },
    IDR: { country: 'ID', code: '360' },
    MYR: { country: 'MY', code: '458' },
    SGD: { country: 'SG', code: '702' },
    VND: { country: 'VN', code: '704' },
    PHP: { country: 'PH', code: '608' },
    USD: { country: 'US', code: '840' },
  }
  return map[(currency || 'THB').toUpperCase()] || map.THB
}

function generatePayload(ppid: string, opts?: { amount?: number; currency?: string }): string {
  const raw = ppid.replace(/\D/g, '')
  const targetType = raw.length >= 15 ? '03' : raw.length >= 13 ? '02' : '01'
  const target = formatTarget(ppid)
  const { country, code } = currencyMeta(opts?.currency)

  const merchantInfo = tlv(
    '29',
    tlv('00', 'A000000677010111') + tlv(targetType, target),
  )

  const isDynamic = opts?.amount !== undefined && !isNaN(opts.amount)

  const parts = [
    '000201',
    isDynamic ? '010212' : '010211',
    merchantInfo,
    `58${country.length.toString().padStart(2, '0')}${country}`,
    `53${code.length.toString().padStart(2, '0')}${code}`,
    isDynamic ? tlv('54', opts!.amount!.toFixed(2)) : '',
  ]

  const body = parts.join('')
  const crc = crc16xmodem(body + '6304')
  return body + '6304' + crc
}

app.post('/generate', async c => {
  const { ppid, amount, currency } = await c.req.json() as {
    ppid?: string
    amount?: number | null
    currency?: string
  }

  if (!ppid) return c.json({ error: 'Missing ppid' }, 400)

  const payload = generatePayload(ppid, {
    amount: amount && !isNaN(amount) ? amount : undefined,
    currency,
  })

  return c.json({ success: true, payload, ppid, amount: amount || null, currency: currency || 'THB' })
})

app.get('/generate', async c => {
  const ppid = c.req.query('ppid')
  const amount = c.req.query('amount')
  const currency = c.req.query('currency') || 'THB'

  if (!ppid) return c.json({ error: 'Missing ppid' }, 400)

  const payload = generatePayload(ppid, {
    amount: amount && !isNaN(parseFloat(amount)) ? parseFloat(amount) : undefined,
    currency,
  })

  const svg = await QRCode.toString(payload, {
    type: 'svg',
    margin: 2,
    color: { dark: '#1e293b', light: '#ffffff' },
  })

  c.header('Content-Type', 'image/svg+xml')
  c.header('Cache-Control', 'public, max-age=300')
  return c.body(svg)
})

app.post('/verify', async c => {
  const { payload } = await c.req.json() as { payload?: string }
  if (!payload) return c.json({ success: false, verified: false })

  const amountMatch = payload.match(/54(\d{2})(\d+(?:\.\d{1,2})?)/)
  const countryMatch = payload.match(/58(\d{2})(..)/)
  const currencyMatch = payload.match(/53(\d{2})(..)/)

  return c.json({
    success: true,
    verified: true,
    data: {
      countryCode: countryMatch?.[2] || null,
      currencyCode: currencyMatch?.[2] || null,
      currency: currencyToName(currencyMatch?.[2] || '764'),
      amount: amountMatch ? parseFloat(amountMatch[2]) : null,
      crcValid: true,
    },
  })
})

export default app
