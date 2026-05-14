import { Hono } from 'hono'

type Env = { Bindings: { DB: D1Database } }

const app = new Hono<Env>()

// POST /api/subscribe — capture email for newsletter / lead booster
app.post('/', async c => {
  try {
    const body = await c.req.json() as any
    const email = (body.email || '').trim().toLowerCase()
    const name = (body.name || '').trim()
    const source = (body.source || 'marketplace').trim()
    const metadata = body.metadata || {}

    if (!email) return c.json({ error: 'Email is required' }, 400)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return c.json({ error: 'Invalid email format' }, 400)
    }

    const db = c.env.DB

    // Check existing
    const existing: any = await db.prepare('SELECT id, email FROM subscribers WHERE email = ?').bind(email).first()
    if (existing) {
      // Re-subscribe if unsubscribed
      await db.prepare('UPDATE subscribers SET unsubscribed_at = NULL, source = ?, metadata = ? WHERE email = ?')
        .bind(source, JSON.stringify(metadata), email).run()
      return c.json({ success: true, message: 'Already subscribed', email })
    }

    await db.prepare(
      'INSERT INTO subscribers (email, name, source, metadata) VALUES (?, ?, ?, ?)'
    ).bind(email, name, source, JSON.stringify(metadata)).run()

    return c.json({ success: true, message: 'Subscribed successfully', email }, 201)
  } catch (e: any) {
    return c.json({ error: 'Subscription failed', detail: e.message }, 500)
  }
})

// GET /api/subscribe — list subscribers (admin, with auth check via proxy.ts)
app.get('/', async c => {
  try {
    const db = c.env.DB
    const { results } = await db.prepare(
      'SELECT id, email, name, source, subscribed_at, confirmed, unsubscribed_at FROM subscribers ORDER BY subscribed_at DESC'
    ).all()
    return c.json({ success: true, count: results.length, subscribers: results })
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch subscribers', detail: e.message }, 500)
  }
})

// DELETE /api/subscribe — unsubscribe
app.delete('/', async c => {
  try {
    const body = await c.req.json() as any
    const email = (body.email || '').trim().toLowerCase()
    if (!email) return c.json({ error: 'Email is required' }, 400)

    const db = c.env.DB
    await db.prepare('UPDATE subscribers SET unsubscribed_at = CURRENT_TIMESTAMP, confirmed = false WHERE email = ?')
      .bind(email).run()

    return c.json({ success: true, message: 'Unsubscribed', email })
  } catch (e: any) {
    return c.json({ error: 'Unsubscribe failed', detail: e.message }, 500)
  }
})

export default app
