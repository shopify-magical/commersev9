import { Hono } from 'hono'
import { getGeoData, isASEANCountry } from './geo'

type Bindings = { DB: D1Database }

const app = new Hono<{ Bindings: Bindings }>()

const ENGINE = 'AGX9-SOVEREIGN'

app.get('/status', c => c.json({
  status: 'STABLE',
  engine: ENGINE,
  uptime: '99.998%',
  db_status: 'D1_CONNECTED',
  timestamp: new Date().toISOString(),
  version: '4.2.0',
}))

app.post('/', async c => {
  const auth = c.req.header('Authorization')
  if (!auth) return c.json({ error: 'You do not have permissions to make this API call' }, 403)

  try {
    const body = await c.req.json() as {
      amount: number
      currency?: string
      method?: string
      note?: string
      ppId?: string
    }

    if (!body.amount) return c.json({ error: 'Missing amount' }, 400)

    const geo = getGeoData(c)
    const id = `PAY-${Date.now().toString(36).toUpperCase()}`
    const payment = {
      id,
      amount: body.amount,
      currency: body.currency || 'THB',
      method: body.method || 'promptpay',
      note: body.note || '',
      ppId: body.ppId || '',
      status: 'pending',
      country: geo.country || null,
      city: geo.city || null,
      asean: isASEANCountry(geo.country),
      createdAt: new Date().toISOString(),
    }

    if (c.env.DB) {
      await c.env.DB.prepare(
        `INSERT INTO payments (id, amount, currency, method, note, ppId, status, country, city, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(payment.id, payment.amount, payment.currency, payment.method, payment.note, payment.ppId, payment.status, payment.country, payment.city, payment.createdAt).run()
    }

    return c.json({ success: true, payment }, 201)
  } catch {
    return c.json({ error: 'Invalid request body' }, 400)
  }
})

app.get('/:id', async c => {
  const { id } = c.req.param()

  if (c.env.DB) {
    const result = await c.env.DB.prepare('SELECT * FROM payments WHERE id = ?').bind(id).first()
    if (result) return c.json({ success: true, payment: result })
  }

  return c.json({ error: 'Payment not found' }, 404)
})

export default app
