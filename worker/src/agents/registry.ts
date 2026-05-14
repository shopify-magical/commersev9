import { registerAgent, Task } from '../a2a'

interface AgentHandler {
  id: string
  name: string
  skills: string[]
  handler: (task: Task) => Promise<any>
}

const agentList: AgentHandler[] = []

function def(id: string, name: string, skills: string[], fn: (task: Task) => Promise<any>) {
  agentList.push({ id, name, skills, handler: fn })
  registerAgent(id, name, skills, fn)
}

// ── Bob — Merchant Agent ──
def('bob', 'Bob — Merchant', [
  'dev.ucp.catalog.product',
  'dev.ucp.shopping.checkout',
  'dev.ucp.shopping.fulfillment',
  'dev.ucp.shopping.payment',
  'dev.ucp.social.broadcast',
], async task => {
  const { action, data } = task.payload
  switch (action) {
    case 'search_products':
      return { products: [], message: 'Product search delegated to DB (stub)' }
    case 'create_checkout':
      return { checkoutId: `chk-${Date.now()}`, total: data?.total || 0, status: 'incomplete' }
    case 'process_payment':
      return { paymentId: `pay-${Date.now()}`, status: 'completed' }
    case 'create_order':
      return { orderId: `ord-${Date.now()}`, status: 'confirmed' }
    case 'get_fulfillment_options':
      return { methods: ['delivery', 'pickup'], rates: { delivery: 5.0, pickup: 0 } }
    case 'social_post':
      return { action: 'social_post', text: data?.text || '', platforms: data?.platforms || [], status: 'delegated' }
    default:
      throw new Error(`Unknown action: ${action}`)
  }
})

// ── Alice — Buyer Agent ──
def('alice', 'Alice — Buyer', [
  'dev.ucp.shopping.checkout',
  'dev.ucp.catalog.product',
], async task => {
  const { action, data } = task.payload
  switch (action) {
    case 'recommend_products':
      return { recommendations: [], based_on: data?.preferences || [] }
    case 'create_cart':
      return { cartId: `cart-${Date.now()}`, items: data?.items || [], total: 0 }
    case 'checkout_cart':
      return { redirectUrl: `/checkout?cart=${data?.cartId}`, status: 'redirect' }
    default:
      throw new Error(`Unknown action: ${action}`)
  }
})

// ── Planner — ASI sub-agent ──
def('planner', 'Planner — ASI', ['dev.ucp.agent.asi.planner'], async task => {
  return { plan: `[Planner] Task broken into objectives: ${task.payload.task || 'generic task'}` }
})

// ── Sensor — ASI sub-agent ──
def('sensor', 'Sensor — ASI', ['dev.ucp.agent.asi.sensor'], async task => {
  return { memories: [], context: { geo: 'TH', asean: true } }
})

// ── Reasoner — ASI sub-agent ──
def('reasoner', 'Reasoner — ASI', ['dev.ucp.agent.asi.reasoner'], async task => {
  return { reasoning: `[Reasoner] Synthesized plan + sensor data for: ${task.payload.plan || 'unknown task'}` }
})

// ── Action — ASI sub-agent ──
def('action', 'Action — ASI', ['dev.ucp.agent.asi.action'], async task => {
  return { output: `[Action] Executed: ${task.payload.reasoning || 'no reasoning provided'}`, status: 'success' }
})

// ── Evaluator — ASI sub-agent ──
def('evaluator', 'Evaluator — ASI', ['dev.ucp.agent.asi.evaluator'], async task => {
  return { score: 0.85, feedback: 'Task completed successfully', improvement: 'None' }
})

// ── Broadcaster — Social Media Agent ──
def('broadcaster', 'Broadcaster — Social', [
  'dev.ucp.social.broadcast',
  'dev.ucp.social.facebook',
  'dev.ucp.social.twitter',
  'dev.ucp.social.linkedin',
], async task => {
  const { action, data } = task.payload
  switch (action) {
    case 'post': {
      const text = data?.text || ''
      if (!text) throw new Error('post requires text')
      const env = (task as any).env || {}
      const MEMORY_KV = env.MEMORY_KV
      if (!MEMORY_KV) return { status: 'skipped', reason: 'MEMORY_KV not available (requires Cloudflare Workers runtime)' }

      const { getAdapter, getPlatformConfig } = await import('../social/index')
      let platforms = data?.platforms || []
      if (!platforms.length) {
        const { getAllAdapters } = await import('../social/index')
        platforms = getAllAdapters().filter(a => a.isConfigured({ MEMORY_KV })).map(a => a.platform)
      }

      const results = []
      for (const pid of platforms) {
        const adapter = getAdapter(pid)
        if (!adapter) { results.push({ platform: pid, success: false, error: 'unknown platform' }); continue }
        const configured = await adapter.isConfigured({ MEMORY_KV })
        if (!configured) { results.push({ platform: pid, success: false, error: 'not configured' }); continue }
        const r = await adapter.post({ text, mediaUrls: data?.mediaUrls, link: data?.link, tags: data?.tags }, { MEMORY_KV })
        results.push(r)
      }
      return { status: 'completed', results, summary: `${results.filter(r => r.success).length}/${results.length} posted` }
    }
    case 'status':
      return { status: 'ready', platforms: ['facebook', 'twitter', 'linkedin'] }
    default:
      throw new Error(`Unknown action: ${action}`)
  }
})

export { agentList }
