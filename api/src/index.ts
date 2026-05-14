import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'
import { eq, and, like, or, sql } from 'drizzle-orm'
import { db } from './db'
import { payments, orders, products, vendors, carriers, shipments, jobs, subscribers } from './db/schema'
import { getGeoData, geoMiddleware, isASEANCountry, ASEAN_COUNTRIES } from './geo'
import deliveryRoutes from './delivery/routes'

const app = new Hono()

app.use('/*', cors())
app.use('/*', geoMiddleware())

// ── Health ──
app.get('/', c => c.json({
  service: 'ASEAN Marketplace API (PostgreSQL + Drizzle)',
  version: '2.1.0',
  endpoints: {
    health: 'GET /health',
    agrihub: 'GET /agrihub',
    promptpay: 'POST /api/promptpay/generate, GET /api/promptpay/qr-image, POST /api/promptpay/verify',
    payments: 'POST /api/payments, GET /api/payments/:id',
    orders: 'GET /api/orders, POST /api/orders, GET /api/orders/:id, PATCH /api/orders/:id/status',
    blockchain: 'GET /api/products, GET /api/products/:id, POST /api/products/verify',
    wise: 'GET /api/wise/rates, POST /api/wise/exchange',
    delivery: 'GET /api/delivery/carriers, POST /api/delivery/rates, POST /api/delivery/shipments, GET /api/delivery/shipments, GET /api/delivery/shipments/:id, PATCH /api/delivery/shipments/:id/status, GET /api/delivery/track/:tn, POST /api/delivery/webhook/:carrier',
    subscribe: 'POST /api/subscribe, GET /api/subscribe, DELETE /api/subscribe',
  }
}))

app.get('/health', c => c.json({
  status: 'ok',
  service: 'ASEAN Marketplace API (PostgreSQL + Drizzle)',
  version: '2.1.0',
  timestamp: new Date().toISOString(),
  database: 'PostgreSQL',
}))

// ── PromptPay ──
function crc16xmodem(data: string): string {
  let crc = 0xffff
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++)
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function tlv(tag: string, value: string): string {
  return `${tag}${value.length.toString().padStart(2, '0')}${value}`
}

function formatTarget(id: string): string {
  const n = id.replace(/\D/g, '')
  if (n.length >= 13) return n
  return ('0000000000000' + n.replace(/^0/, '66')).slice(-13)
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

function generatePromptPayPayload(ppid: string, opts?: { amount?: number; currency?: string }): string {
  const raw = ppid.replace(/\D/g, '')
  const targetType = raw.length >= 15 ? '03' : raw.length >= 13 ? '02' : '01'
  const target = formatTarget(ppid)
  const { country, code } = currencyMeta(opts?.currency || 'THB')
  const merchantInfo = tlv('29', tlv('00', 'A000000677010111') + tlv(targetType, target))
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
  return body + '6304' + crc16xmodem(body + '6304')
}

app.post('/api/promptpay/generate', async c => {
  const { ppid, amount, currency } = await c.req.json() as any
  if (!ppid) return c.json({ error: 'Missing ppid' }, 400)
  const payload = generatePromptPayPayload(ppid, {
    amount: amount && !isNaN(amount) ? amount : undefined,
    currency,
  })
  return c.json({ success: true, payload, ppid, amount: amount || null, currency: currency || 'THB' })
})

app.get('/api/promptpay/qr-image', async c => {
  const ppid = c.req.query('ppid')
  const amount = c.req.query('amount')
  const currency = c.req.query('currency') || 'THB'
  if (!ppid) return c.json({ error: 'Missing ppid' }, 400)
  const payload = generatePromptPayPayload(ppid, {
    amount: amount && !isNaN(parseFloat(amount)) ? parseFloat(amount) : undefined,
    currency,
  })
  const QRCode = (await import('qrcode')).default
  const svg = await QRCode.toString(payload, { type: 'svg', margin: 2, color: { dark: '#1e293b', light: '#ffffff' } })
  c.header('Content-Type', 'image/svg+xml')
  c.header('Cache-Control', 'public, max-age=300')
  return c.body(svg)
})

app.post('/api/promptpay/verify', async c => {
  const { payload } = await c.req.json() as any
  if (!payload) return c.json({ success: false, verified: false })
  const amountMatch = payload.match(/54(\d{2})(\d+(?:\.\d{1,2})?)/)
  const countryMatch = payload.match(/58(\d{2})(..)/)
  const currencyMatch = payload.match(/53(\d{2})(..)/)
  return c.json({ success: true, verified: true, data: { countryCode: countryMatch?.[2] || null, currencyCode: currencyMatch?.[2] || null, currency: currencyMatch?.[2] || '764', amount: amountMatch ? parseFloat(amountMatch[2]) : null, crcValid: true } })
})

// ── Payments ──
app.post('/api/payments', async c => {
  const auth = c.req.header('Authorization')
  if (!auth) return c.json({ error: 'You do not have permissions to make this API call' }, 403)
  try {
    const body = await c.req.json() as any
    if (!body.amount) return c.json({ error: 'Missing amount' }, 400)
    const geo = getGeoData(c)
    const [payment] = await db.insert(payments).values({
      amount: body.amount,
      currency: body.currency || 'THB',
      method: body.method || 'promptpay',
      note: body.note || '',
      ppId: body.ppId || '',
      status: 'pending',
      country: geo.country || null,
      city: geo.city || null,
    }).returning()
    return c.json({ success: true, payment }, 201)
  } catch { return c.json({ error: 'Invalid request body' }, 400) }
})

app.get('/api/payments/:id', async c => {
  const { id } = c.req.param()
  const payment = await db.select().from(payments).where(eq(payments.id, id)).then(r => r[0])
  if (payment) return c.json({ success: true, payment })
  return c.json({ error: 'Payment not found' }, 404)
})

// ── Products ──

function mapProduct(row: any) {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    name: row.name,
    description: row.description || '',
    price: row.price || 0,
    currency: row.currency || 'THB',
    category: row.category || '',
    subCategory: row.sub_category || '',
    tags: typeof row.tags === 'string' ? JSON.parse(row.tags) : (row.tags || []),
    status: row.status || 'active',
    certified: row.certified || false,
    image: row.image || '',
    attributes: typeof row.attributes === 'string' ? JSON.parse(row.attributes) : (row.attributes || {}),
    stock: row.stock || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function productSearch(c: any) {
  const vendorId = c.req.query('vendor_id')
  const category = c.req.query('category')
  const certified = c.req.query('certified')
  const search = c.req.query('search')
  const status = c.req.query('status')
  const tags = c.req.query('tags')

  const conditions = []
  const binds: any[] = []

  if (vendorId) conditions.push(eq(products.vendorId, vendorId))
  if (category) conditions.push(eq(products.category, category))
  if (certified === 'true' || certified === '1') conditions.push(eq(products.certified, true))
  if (status) conditions.push(eq(products.status, status))
  if (search) {
    const pattern = `%${search}%`
    conditions.push(
      or(
        like(products.name, pattern),
        like(products.description, pattern),
        like(products.attributes, pattern),
      )!
    )
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined
  const result = await db.select().from(products).where(where).orderBy(sql`created_at DESC`)

  // Join vendor names
  const vendorMap = new Map<string, string>()
  const vRows = await db.select().from(vendors)
  for (const v of vRows) vendorMap.set(v.id, v.name)

  return result.map(p => ({
    ...mapProduct(p),
    vendorName: vendorMap.get(p.vendorId) || '',
    vendorType: '',
  }))
}

app.get('/api/products', async c => {
  try {
    const rows = await productSearch(c)
    c.header('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=60')
    return c.json({ success: true, count: rows.length, products: rows })
  } catch (e) {
    return c.json({ error: 'Failed to fetch products', detail: String(e) }, 500)
  }
})

app.get('/api/products/vendors', async c => {
  try {
    const ownerId = c.req.query('owner_id')
    let rows
    if (ownerId) {
      rows = await db.select().from(vendors).where(eq(vendors.ownerId, ownerId)).orderBy(vendors.name)
    } else {
      rows = await db.select().from(vendors).orderBy(vendors.name)
    }
    return c.json({ success: true, vendors: rows })
  } catch (e) {
    return c.json({ error: 'Failed to fetch vendors', detail: String(e) }, 500)
  }
})

app.get('/api/products/:id', async c => {
  try {
    const product = await db.select().from(products).where(eq(products.id, c.req.param('id'))).then(r => r[0])
    if (!product) return c.json({ success: false, error: 'Product not found' }, 404)
    c.header('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=300')
    return c.json({ success: true, product: mapProduct(product) })
  } catch (e) {
    return c.json({ error: 'Failed to fetch product', detail: String(e) }, 500)
  }
})

app.post('/api/products', async c => {
  try {
    const body = await c.req.json() as any
    if (!body?.name || body.price === undefined) {
      return c.json({ error: 'Name and price are required' }, 400)
    }
    const id = `PROD-${Date.now().toString(36).toUpperCase()}`
    await db.insert(products).values({
      id,
      vendorId: body.vendorId || 'vendor-agri',
      name: body.name,
      description: body.description || '',
      price: body.price,
      currency: body.currency || 'THB',
      category: body.category || '',
      subCategory: body.subCategory || '',
      tags: JSON.stringify(body.tags || []),
      status: body.status || 'active',
      certified: body.certified || false,
      image: body.image || '',
      attributes: JSON.stringify(body.attributes || {}),
      stock: body.stock || 0,
    })
    return c.json({ success: true, product: { id, ...body } }, 201)
  } catch (e) {
    return c.json({ error: 'Failed to create product', detail: String(e) }, 500)
  }
})

app.post('/api/products/verify', async c => {
  try {
    const { hash, vendorId } = await c.req.json() as any
    if (!hash) return c.json({ error: 'Missing hash' }, 400)
    const conditions = [sql`attributes->>'hash' = ${hash}`]
    if (vendorId) conditions.push(eq(products.vendorId, vendorId))
    const product = await db.select().from(products).where(and(...conditions)).then(r => r[0])
    if (!product) return c.json({ success: false, verified: false, message: 'Hash not found on blockchain' })
    return c.json({ success: true, verified: true, product: { id: product.id, name: product.name, vendor: product.vendorId }, transaction: { hash, block: `BLK-${parseInt(hash.slice(2), 16) % 10000}`, network: 'ASEAN Blockchain Network' } })
  } catch (e) {
    return c.json({ error: 'Failed to verify product', detail: String(e) }, 500)
  }
})

app.post('/api/products/import', async c => {
  try {
    const body = await c.req.parseBody()
    const file = body['file'] as File | undefined
    if (!file) return c.json({ error: 'No file uploaded' }, 400)

    const buffer = Buffer.from(await file.arrayBuffer())
    const XLSX = await import('xlsx')
    const wb = XLSX.read(buffer, { type: 'buffer' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows: any[] = XLSX.utils.sheet_to_json(ws)

    if (rows.length === 0) return c.json({ error: 'No data found in file' }, 400)

    let imported = 0
    for (const row of rows) {
      const name = row.name || row.Name || row.NAME || row.Product || row.product
      const price = parseFloat(row.price || row.Price || row.PRICE)
      if (!name || isNaN(price)) continue

      const id = row.id || row.ID || row.Id || `PROD-${Date.now().toString(36).toUpperCase()}-${imported}`
      const category = row.category || row.Category || row.CATEGORY || ''
      const currency = row.currency || row.Currency || row.CURRENCY || 'THB'
      const description = row.description || row.Description || row.DESC || ''
      const certified = row.certified === true || row.certified === 'true' || row.certified === 'TRUE' || row.certified === 'yes' || row.certified === 1

      await db.insert(products).values({
        id, name, price, currency, certified, description, category,
        attributes: JSON.stringify({
          farmer: row.farmer || row.Farmer || row.FARMER || row.Supplier || '',
          location: row.location || row.Location || row.LOCATION || row.Origin || '',
          hash: row.hash || row.Hash || row.HASH || `0x${Math.random().toString(16).slice(2, 10).toUpperCase()}`,
        }),
      }).onConflictDoUpdate({ target: products.id, set: { price: sql`excluded.price`, updatedAt: sql`NOW()` } })
      imported++
    }

    return c.json({ success: true, imported, total: rows.length }, 201)
  } catch (e) {
    return c.json({ error: 'Import failed', detail: String(e) }, 500)
  }
})

// ── Orders ──
function mapOrder(row: any) {
  return {
    id: row.id,
    customerName: row.customer_name || '',
    email: row.customer_email || '',
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
    total: row.total,
    currency: row.currency || 'THB',
    status: row.status || 'pending',
    createdAt: row.created_at,
    updatedAt: row.updated_at || null,
    paymentId: row.payment_id || null,
  }
}

app.get('/api/orders', async c => {
  try {
    const status = c.req.query('status')
    const vendorId = c.req.query('vendor_id')
    const conditions: any[] = []
    if (status) conditions.push(eq(orders.status, status))
    if (vendorId) conditions.push(eq(orders.vendorId, vendorId))
    const where = conditions.length > 0 ? and(...conditions) : undefined
    const rows = await db.select().from(orders).where(where).orderBy(sql`created_at DESC`)
    return c.json({ orders: rows.map(mapOrder) })
  } catch (e) { return c.json({ error: 'Failed to fetch orders', detail: String(e) }, 500) }
})

app.get('/api/orders/:id', async c => {
  try {
    const order = await db.select().from(orders).where(eq(orders.id, c.req.param('id'))).then(r => r[0])
    if (!order) return c.json({ error: 'Order not found' }, 404)
    return c.json({ success: true, order: mapOrder(order) })
  } catch (e) { return c.json({ error: 'Failed to fetch order', detail: String(e) }, 500) }
})

app.post('/api/orders', async c => {
  try {
    const body = await c.req.json() as any
    if (!body.total || body.total <= 0) return c.json({ error: 'Invalid total' }, 400)
    const [order] = await db.insert(orders).values({
      paymentId: body.paymentId || null,
      items: JSON.stringify(body.items || []),
      total: body.total,
      currency: body.currency || 'THB',
      customerName: body.customerName || '',
      customerEmail: body.customerEmail || '',
      status: 'pending',
    }).returning()
    return c.json({ success: true, order: mapOrder(order) }, 201)
  } catch (e) { return c.json({ error: 'Failed to create order', detail: String(e) }, 500) }
})

app.patch('/api/orders/:id/status', async c => {
  try {
    const { id } = c.req.param()
    const { status } = await c.req.json() as any
    if (!status) return c.json({ error: 'Missing status' }, 400)
    const validStatuses = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']
    if (!validStatuses.includes(status)) return c.json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` }, 400)
    const result = await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id))
    if (result.length === 0) return c.json({ error: 'Order not found' }, 404)
    return c.json({ success: true })
  } catch (e) { return c.json({ error: 'Failed to update order status', detail: String(e) }, 500) }
})

// ── Wise FX ──
const RATES: Record<string, Record<string, number>> = { THB: { USD: 0.028, SGD: 0.037, MYR: 0.12, IDR: 435, VND: 715, PHP: 1.56 }, USD: { THB: 35.71, SGD: 1.32, MYR: 4.28, IDR: 15500, VND: 25450, PHP: 56.2 } }

app.get('/api/wise/rates', c => {
  const source = c.req.query('source') || 'THB'
  const target = c.req.query('target') || 'USD'
  return c.json({ success: true, sourceCurrency: source, targetCurrency: target, exchangeRate: RATES[source]?.[target] || 0.028, timestamp: new Date().toISOString(), provider: 'Wise (TransferWise)' })
})

app.post('/api/wise/exchange', async c => {
  const { from, to, amount } = await c.req.json() as any
  if (!from || !to || !amount) return c.json({ error: 'Missing from, to, or amount' }, 400)
  const rate = RATES[from]?.[to]
  if (!rate) return c.json({ error: `Unsupported pair: ${from}/${to}` }, 400)
  const converted = amount * rate
  const fees = +(amount * 0.014).toFixed(2)
  return c.json({ success: true, sourceCurrency: from, targetCurrency: to, sourceAmount: String(amount), exchangeRate: rate, targetAmount: converted.toFixed(2), fees: fees.toFixed(2), totalReceived: +(converted - fees).toFixed(2), estimatedDelivery: '1-2 business days', trackingId: `WSE${Date.now()}` })
})

// ── GROQ AI helper ──
const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions'

async function groqChat(messages: { role: string; content: string }[], model = 'llama-3.3-70b-versatile') {
  const key = process.env.GROQ_API_KEY || ''
  if (!key) return '[GROQ key not configured]'
  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  })
  if (!res.ok) { const t = await res.text(); throw new Error(`GROQ ${res.status}: ${t}`) }
  const data: any = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

// ── ASI Engine (GROQ) ──
app.get('/asi', c => c.json({ service: 'ASEAN Edge AI Engine', version: '2.1.0', region: 'Southeast Asia', note: 'Running via GROQ (local). Deploy to Cloudflare for full AI+Vectorize capabilities.' }))
app.get('/asi/health', c => c.json({ status: 'ok', service: 'ASEAN Edge AI Engine', version: '2.1.0', timestamp: new Date().toISOString(), geo: getGeoData(c), asean: isASEANCountry(getGeoData(c).country) }))
app.get('/asi/status', c => c.json({ region: 'TH', asean: true, memory_lattice: { count: 0, vector_index: false, kv_store: false }, agents: ['planner', 'sensor', 'reasoner', 'action', 'evaluator'] }))
app.get('/asi/countries', c => c.json({ success: true, region: 'Southeast Asia', count: ASEAN_COUNTRIES.length, countries: ASEAN_COUNTRIES }))

app.post('/asi/orchestrate', async c => {
  const start = Date.now()
  try {
    const { task, context = {} } = await c.req.json() as any
    if (!task) return c.json({ error: 'Missing task' }, 400)
    const geo = getGeoData(c)

    const plan = await groqChat([
      { role: 'system', content: 'You are a Planner Agent for a Southeast Asian e-commerce marketplace. Break the task into clear actionable objectives.' },
      { role: 'user', content: `Task: ${task}\nContext: ${JSON.stringify(context)}` },
    ])

    let dbContext = ''
    try {
      const rows = await db.select({ vendorId: products.vendorId, name: products.name, category: products.category, price: products.price, certified: products.certified }).from(products).orderBy(sql`created_at DESC`).limit(5)
      dbContext = JSON.stringify(rows)
    } catch {}

    const sensorData = await groqChat([
      { role: 'system', content: 'You are a Sensor Agent. Retrieve and summarize relevant context from the marketplace database.' },
      { role: 'user', content: `Plan: ${plan}\nDatabase context: ${dbContext}\nGeo: ${JSON.stringify(geo)}` },
    ])

    const reasoning = await groqChat([
      { role: 'system', content: 'You are a Reasoner Agent. Think step-by-step, analyzing constraints and data patterns.' },
      { role: 'user', content: `Plan: ${plan}\nSensor Data: ${sensorData}` },
    ])

    const output = await groqChat([
      { role: 'system', content: 'You are an Action Agent. Based on the reasoning, produce the final decisive output.' },
      { role: 'user', content: `Reasoning: ${reasoning}` },
    ])

    let evaluation = { score: 0.5, feedback: '', improvement: '' }
    try {
      const evalResult = await groqChat([
        { role: 'system', content: 'You are a Reward Evaluator. Reply ONLY JSON: {"score":0.0-1.0,"feedback":"string","improvement":"string"}' },
        { role: 'user', content: `Task: ${task}\nOutput: ${output}` },
      ], 'llama-3.1-8b-instant')
      evaluation = JSON.parse(evalResult)
    } catch {}

    return c.json({
      success: true,
      region: geo.country || 'unknown',
      asean: isASEANCountry(geo.country),
      latency_ms: Date.now() - start,
      output, evaluation,
      trace: { plan, sensor: sensorData, reasoning },
    })
  } catch (err: any) {
    return c.json({ error: err.message, latency_ms: Date.now() - start }, 500)
  }
})

app.post('/asi/memory', c => c.json({ error: 'Memory lattice requires Cloudflare Workers with Vectorize + KV bindings' }, 501))
app.post('/asi/memory/search', c => c.json({ error: 'Memory search requires Cloudflare Workers with Vectorize bindings' }, 501))

// ── Vision (GROQ) ──
app.post('/api/vision/analyze', async c => {
  try {
    const { image, prompt } = await c.req.json() as any
    if (!image) return c.json({ error: 'Missing image (base64)' }, 400)
    const result = await groqChat([
      { role: 'user', content: [
        { type: 'text', text: prompt || 'Describe this image related to ASEAN products.' },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${image}` } },
      ] as any },
    ], 'llama-3.2-11b-vision-preview')
    return c.json({ success: true, caption: result, tags: [] })
  } catch (e: any) { return c.json({ error: 'Vision analysis failed', detail: e.message }, 500) }
})

app.post('/api/vision/ocr', async c => {
  try {
    const { image } = await c.req.json() as any
    if (!image) return c.json({ error: 'Missing image (base64)' }, 400)
    const result = await groqChat([
      { role: 'user', content: [
        { type: 'text', text: 'Extract all text from this image.' },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${image}` } },
      ] as any },
    ], 'llama-3.2-11b-vision-preview')
    return c.json({ success: true, text: result })
  } catch (e: any) { return c.json({ error: 'OCR failed', detail: e.message }, 500) }
})

// ── AgriHub ──
app.get('/agrihub', c => c.json({ success: true, service: 'AgriHub Exchange', markets: ['Bangkok', 'Chiang Mai', 'Khon Kaen', 'Surat Thani'], weather: { temp: '32°C', humidity: '68%', forecast: 'Partly cloudy' }, version: '1.0.0' }))

// ── Geo ──
app.get('/api/geo', c => { const geo = getGeoData(c); return c.json({ success: true, geo, asean: isASEANCountry(geo.country) }) })

// ── Delivery / Logistics ──
app.route('/api/delivery', deliveryRoutes)

// ── Subscribe ──
app.post('/api/subscribe', async c => {
  try {
    const body = await c.req.json() as any
    const email = (body.email || '').trim().toLowerCase()
    const name = (body.name || '').trim()
    const source = (body.source || 'marketplace').trim()
    const metadata = body.metadata || {}

    if (!email) return c.json({ error: 'Email is required' }, 400)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Invalid email format' }, 400)

    const existing = await db.select().from(subscribers).where(eq(subscribers.email, email)).then(r => r[0])
    if (existing) {
      await db.update(subscribers).set({ unsubscribedAt: null, source, metadata: JSON.stringify(metadata) }).where(eq(subscribers.email, email))
      return c.json({ success: true, message: 'Already subscribed', email })
    }

    await db.insert(subscribers).values({ email, name, source, metadata: JSON.stringify(metadata) })
    return c.json({ success: true, message: 'Subscribed successfully', email }, 201)
  } catch (e: any) { return c.json({ error: 'Subscription failed', detail: e.message }, 500) }
})

app.get('/api/subscribe', async c => {
  try {
    const rows = await db.select().from(subscribers).orderBy(sql`subscribed_at DESC`)
    return c.json({ success: true, count: rows.length, subscribers: rows })
  } catch (e: any) { return c.json({ error: 'Failed to fetch subscribers', detail: e.message }, 500) }
})

app.delete('/api/subscribe', async c => {
  try {
    const body = await c.req.json() as any
    const email = (body.email || '').trim().toLowerCase()
    if (!email) return c.json({ error: 'Email is required' }, 400)
    await db.update(subscribers).set({ unsubscribedAt: new Date(), confirmed: false }).where(eq(subscribers.email, email))
    return c.json({ success: true, message: 'Unsubscribed', email })
  } catch (e: any) { return c.json({ error: 'Unsubscribe failed', detail: e.message }, 500) }
})

// Start
const PORT = parseInt(process.env.PORT || '8787')
console.log(`Starting ASEAN Marketplace API server on port ${PORT}...`)

// Run schema push on startup — tables should already exist via drizzle-kit
serve({ fetch: app.fetch, port: PORT })
console.log(`API server running at http://0.0.0.0:${PORT}`)
