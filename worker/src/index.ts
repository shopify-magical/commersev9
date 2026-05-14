import { Hono } from 'hono'
import { cors } from 'hono/cors'
import promptpay from './promptpay'
import payments from './payments'
import blockchain from './blockchain'
import wise from './wise'
import vision from './vision'
import asi from './asi'
import agrihub from './agrihub'
import orders from './orders'
import ucp from './ucp'
import a2a from './a2a'
import './agents/registry'
import social from './social/broadcast'
import subscribe from './subscribe'
import { geoMiddleware, getGeoData, isASEANCountry } from './geo'

type Bindings = {
  DB: D1Database
  AI: Ai
  VECTOR_INDEX: VectorizeIndex
  MEMORY_KV: KVNamespace
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/*', cors())
app.use('/*', geoMiddleware())

app.get('/', c => c.json({
  service: 'ASEAN Marketplace API + Edge AI Engine',
  version: '2.0.0',
  endpoints: {
    health: 'GET /health',
    agrihub: 'GET /agrihub',
    asia: 'GET /asi',
    orchestrate: 'POST /asi/orchestrate',
    memory: 'POST /asi/memory',
    promptpay: 'POST /api/promptpay/generate, GET /api/promptpay/qr-image, POST /api/promptpay/verify',
    payments: 'POST /api/payments, GET /api/payments/:id',
    orders: 'GET /api/orders, POST /api/orders, GET /api/orders/:id, PATCH /api/orders/:id/status',
    blockchain: 'GET /api/products, GET /api/products/:id, POST /api/products/verify',
    wise: 'GET /api/wise/rates, POST /api/wise/exchange',
    vision: 'POST /api/vision/analyze, POST /api/vision/ocr',
    ucp: 'GET /.well-known/ucp',
    a2a: {
      agentCard: 'GET /.well-known/agent-card.json',
      agents: 'GET /a2a/agents',
      handshake: 'POST /a2a/handshake',
      tasks: 'POST /a2a/tasks/send',
    },
    social: {
      list: 'GET /api/social',
      post: 'POST /api/social/post',
      configure: 'POST /api/social/configure',
      status: 'GET /api/social/platform/:id',
      remove: 'DELETE /api/social/platform/:id',
    },
    subscribe: 'POST /api/subscribe (subscribe email), GET /api/subscribe (list), DELETE /api/subscribe (unsubscribe)',
  }
}))

app.get('/health', c => c.json({
  status: 'ok',
  service: 'ASEAN Marketplace API + Edge AI',
  version: '2.0.0',
  uptime: '99.998%',
  timestamp: new Date().toISOString(),
  geo: getGeoData(c),
}))

app.get('/api/geo', c => {
  const geo = getGeoData(c)
  return c.json({
    success: true,
    geo,
    asean: isASEANCountry(geo.country),
  })
})

app.route('/api/promptpay', promptpay)
app.route('/api/payments', payments)
app.route('/api/products', blockchain)
app.route('/api/wise', wise)
app.route('/api/vision', vision)
app.route('/asi', asi)
app.route('/agrihub', agrihub)
app.route('/api/orders', orders)
app.route('/', ucp)
app.route('/', a2a)
app.route('/api/social', social)
app.route('/api/subscribe', subscribe)

export default app
