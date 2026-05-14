import { Hono } from 'hono'

const app = new Hono()

const RATES: Record<string, Record<string, number>> = {
  THB: { USD: 0.028, SGD: 0.037, MYR: 0.12, IDR: 435, VND: 715, PHP: 1.56 },
  USD: { THB: 35.71, SGD: 1.32, MYR: 4.28, IDR: 15500, VND: 25450, PHP: 56.2 },
}

const FEE_PCT = 0.014

app.get('/rates', c => {
  const sourceCurrency = c.req.query('source') || 'THB'
  const targetCurrency = c.req.query('target') || 'USD'

  const rate = RATES[sourceCurrency]?.[targetCurrency]

  return c.json({
    success: true,
    sourceCurrency,
    targetCurrency,
    exchangeRate: rate || 0.028,
    timestamp: new Date().toISOString(),
    provider: 'Wise (TransferWise)',
  })
})

app.post('/exchange', async c => {
  const { from, to, amount } = await c.req.json() as {
    from?: string
    to?: string
    amount?: number
  }

  if (!from || !to || !amount) {
    return c.json({ error: 'Missing from, to, or amount' }, 400)
  }

  const rate = RATES[from]?.[to]
  if (!rate) return c.json({ error: `Unsupported pair: ${from}/${to}` }, 400)

  const converted = amount * rate
  const fees = +(amount * FEE_PCT).toFixed(2)
  const total = +(converted - fees).toFixed(2)
  const trackingId = `WSE${Date.now()}`

  return c.json({
    success: true,
    sourceCurrency: from,
    targetCurrency: to,
    sourceAmount: String(amount),
    exchangeRate: rate,
    targetAmount: converted.toFixed(2),
    fees: fees.toFixed(2),
    totalReceived: total.toFixed(2),
    estimatedDelivery: '1-2 business days',
    trackingId,
  })
})

export default app
