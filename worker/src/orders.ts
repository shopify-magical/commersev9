import { Hono } from 'hono'

type Bindings = { DB: D1Database }

const app = new Hono<{ Bindings: Bindings }>()

function mapOrder(row: Record<string, unknown>) {
  return {
    id: row.id,
    customerName: row.customer_name || '',
    email: row.customer_email || '',
    items: typeof row.items === 'string' ? JSON.parse(row.items as string) : (row.items || []),
    total: row.total,
    currency: row.currency || 'THB',
    status: row.status || 'pending',
    createdAt: row.created_at,
    updatedAt: row.updated_at || null,
    paymentId: row.payment_id || null,
  }
}

app.get('/', async c => {
  try {
    const { searchParams } = new URL(c.req.url)
    const status = searchParams.get('status')
    let query = 'SELECT * FROM orders'
    const binds: string[] = []
    if (status) {
      query += ' WHERE status = ?'
      binds.push(status)
    }
    query += ' ORDER BY created_at DESC'
    const { results } = await c.env.DB.prepare(query).bind(...binds).all()
    return c.json({ orders: results.map(mapOrder) })
  } catch (e) {
    return c.json({ error: 'Failed to fetch orders', detail: String(e) }, 500)
  }
})

app.get('/:id', async c => {
  try {
    const { id } = c.req.param()
    const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first()
    if (!order) return c.json({ error: 'Order not found' }, 404)
    return c.json({ success: true, order: mapOrder(order as Record<string, unknown>) })
  } catch (e) {
    return c.json({ error: 'Failed to fetch order', detail: String(e) }, 500)
  }
})

app.post('/', async c => {
  try {
    const body = await c.req.json() as {
      total: number
      currency?: string
      customerName?: string
      customerEmail?: string
      items?: { id: string; name: string; price: number; qty: number }[]
      paymentId?: string
    }
    if (!body.total || body.total <= 0) {
      return c.json({ error: 'Invalid total' }, 400)
    }
    const id = `ORD-${Date.now().toString(36).toUpperCase()}`
    const now = new Date().toISOString()
    await c.env.DB.prepare(
      `INSERT INTO orders (id, payment_id, items, total, currency, customer_name, customer_email, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).bind(
      id,
      body.paymentId || null,
      JSON.stringify(body.items || []),
      body.total,
      body.currency || 'THB',
      body.customerName || '',
      body.customerEmail || '',
      now
    ).run()
    return c.json({
      success: true,
      order: {
        id,
        customerName: body.customerName || '',
        email: body.customerEmail || '',
        items: body.items || [],
        total: body.total,
        currency: body.currency || 'THB',
        status: 'pending',
        createdAt: now,
        updatedAt: null,
        paymentId: body.paymentId || null,
      }
    }, 201)
  } catch (e) {
    return c.json({ error: 'Failed to create order', detail: String(e) }, 500)
  }
})

app.patch('/:id/status', async c => {
  try {
    const { id } = c.req.param()
    const { status } = await c.req.json() as { status: string }
    if (!status) return c.json({ error: 'Missing status' }, 400)
    const validStatuses = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']
    if (!validStatuses.includes(status)) {
      return c.json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` }, 400)
    }
    const now = new Date().toISOString()
    const result = await c.env.DB.prepare(
      'UPDATE orders SET status = ?, updated_at = ? WHERE id = ?'
    ).bind(status, now, id).run()
    if (result.meta.changes === 0) return c.json({ error: 'Order not found' }, 404)
    return c.json({ success: true })
  } catch (e) {
    return c.json({ error: 'Failed to update order status', detail: String(e) }, 500)
  }
})

export default app
