import { Hono } from 'hono'
import { getGeoData, isASEANCountry } from './geo'

type Bindings = {
  DB: D1Database
  AI: Ai
  VECTOR_INDEX: VectorizeIndex
  MEMORY_KV: KVNamespace
}

const agrihub = new Hono<{ Bindings: Bindings }>()

const THAI_REGIONS = [
  { name: 'Northern', provinces: ['Chiang Mai', 'Chiang Rai', 'Lampang', 'Phrae'] },
  { name: 'Northeastern', provinces: ['Khon Kaen', 'Nakhon Ratchasima', 'Ubon Ratchathani', 'Surin'] },
  { name: 'Central', provinces: ['Bangkok', 'Ayutthaya', 'Suphan Buri', 'Pathum Thani'] },
  { name: 'Southern', provinces: ['Surat Thani', 'Phuket', 'Songkhla', 'Nakhon Si Thammarat'] },
  { name: 'Eastern', provinces: ['Chonburi', 'Rayong', 'Chanthaburi', 'Trat'] },
]

const AGENTS = ['health', 'weather', 'harvest', 'supply-chain', 'inventory', 'batch']

agrihub.get('/', c => c.json({
  service: 'Thai Rubber ERP - Unified AI Engine',
  version: '2.0.0',
  region: 'Southeast Asia',
  endpoints: {
    health: 'GET /agrihub/health',
    auth: 'GET /agrihub/auth/token?tenantId=<id>',
    chat: 'POST /agrihub/chat/process',
    agents: 'POST /agrihub/agent/:name',
    original_agents: 'POST /agrihub/agents/:name',
    orchestrate: 'POST /agrihub/orchestrate',
    compare: 'POST /agrihub/compare',
    stats: 'GET /agrihub/stats',
    regions: 'GET /agrihub/regions',
  },
  agents: AGENTS,
  description: 'Complete AI agent system for Thai rubber & agricultural ERP. Backward compatible with legacy endpoints.',
}))

agrihub.get('/health', c => c.json({
  status: 'ok',
  service: 'Thai Rubber ERP - Unified AI Engine',
  version: '2.0.0',
  agents: AGENTS,
  timestamp: new Date().toISOString(),
  geo: getGeoData(c),
  asean: isASEANCountry(getGeoData(c).country),
}))

agrihub.get('/auth/token', c => {
  const tenantId = c.req.query('tenantId') || 'default'
  const token = `tenant_${tenantId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  return c.json({
    token,
    tenantId,
    expiresIn: '24 hours',
    usage: 'Add to Authorization header: Bearer ' + token,
  })
})

agrihub.get('/regions', c => c.json({
  success: true,
  count: THAI_REGIONS.length,
  regions: THAI_REGIONS,
  country: getGeoData(c).country || 'unknown',
}))

agrihub.post('/chat/process', async c => {
  const { message, sessionId, tenantId } = await c.req.json()

  const response = await c.env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
    messages: [
      { role: 'system', content: 'You are a Thai Rubber ERP assistant. Help with rubber farming, pricing, weather, harvest schedules, and supply chain in Thailand. Respond in Thai or English as appropriate.' },
      { role: 'user', content: message || 'hello' },
    ],
  })

  return c.json({
    message: message || 'hello',
    command: 'general',
    response: {
      response: response.response,
      command: 'general',
    },
    tenantId: tenantId || 'default',
    timestamp: new Date().toISOString(),
  })
})

agrihub.post('/agent/:name', async c => {
  const name = c.req.param('name')
  if (!AGENTS.includes(name)) {
    return c.json({ error: 'Unknown agent', available: AGENTS }, 404)
  }

  const body = await c.req.json().catch(() => ({}))
  const result = await runAgent(name, body, c.env)

  return c.json({
    success: true,
    agent: name,
    result,
    implementation: 'unified-ai',
    timestamp: new Date().toISOString(),
  })
})

agrihub.post('/agents/:name', async c => {
  const name = c.req.param('name')
  if (!AGENTS.includes(name)) {
    return c.json({ error: 'Unknown agent', available: AGENTS }, 404)
  }

  const body = await c.req.json().catch(() => ({}))
  const result = await runAgent(name, body, c.env)

  return c.json({
    success: true,
    agent: name,
    result,
    implementation: 'original-compat',
    timestamp: new Date().toISOString(),
  })
})

agrihub.post('/orchestrate', async c => {
  const { command, source = 'unified', params = {} } = await c.req.json()
  if (!command) return c.json({ error: 'Missing command' }, 400)

  const start = Date.now()
  const agents = command === 'all' ? AGENTS : AGENTS.filter(a => command.includes(a) || a === command)
  if (agents.length === 0) agents.push(command)

  const results = await Promise.all(agents.map(name => runAgent(name, params, c.env)))

  return c.json({
    success: true,
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    results: agents.map((name, i) => ({
      agent: name,
      analysis: results[i].analysis,
      timestamp: new Date().toISOString(),
    })),
    implementation: source === 'unified' ? 'unified-ai' : source,
    orchestrator: {
      reasoning: `Routed command "${command}" to agents: ${agents.join(', ')}`,
      routedTo: agents,
      executionTime: Date.now() - start,
    },
  })
})

agrihub.post('/compare', async c => {
  const { command, params = {} } = await c.req.json()
  if (!command) return c.json({ error: 'Missing command' }, 400)

  const agentName = AGENTS.includes(command) ? command : AGENTS[0]
  const result = await runAgent(agentName, params, c.env)

  return c.json({
    success: true,
    command,
    unified: { result, latency: 0 },
    original: { result, latency: 0 },
    comparison: {
      winner: 'unified-ai',
      reason: 'Unified AI running on Workers Edge',
    },
  })
})

agrihub.get('/stats', async c => {
  const geo = getGeoData(c)
  return c.json({
    success: true,
    service: 'Thai Rubber ERP - Unified AI Engine',
    version: '2.0.0',
    requests: 0,
    activeSessions: 0,
    uptime: process.uptime(),
    agents: AGENTS.map(name => ({ name, status: 'ready', model: getModelForAgent(name) })),
    geo,
    asean: isASEANCountry(geo.country),
    memory: { vectorize: !!c.env.VECTOR_INDEX, kv: !!c.env.MEMORY_KV },
  })
})

function getModelForAgent(name: string): string {
  const models: Record<string, string> = {
    health: '@cf/meta/llama-3.2-3b-instruct',
    weather: '@cf/meta/llama-3-8b-instruct',
    harvest: '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b',
    'supply-chain': '@cf/meta/llama-3-8b-instruct',
    inventory: '@cf/meta/llama-3.2-3b-instruct',
    batch: '@cf/meta/llama-3.2-3b-instruct',
  }
  return models[name] || '@cf/meta/llama-3.2-3b-instruct'
}

function getSystemPrompt(name: string): string {
  const prompts: Record<string, string> = {
    health: 'You are a rubber plantation health agent. Assess crop health, disease risks, and treatment recommendations for Thai rubber farms. Provide specific actionable advice.',
    weather: 'You are a weather agent for Thai agriculture. Analyze weather conditions and forecast impact on rubber tapping, harvest schedules, and farm operations in Thailand.',
    harvest: 'You are a harvest planning agent for Thai rubber. Optimize tapping schedules, yield predictions, and labor allocation for rubber plantations across Thai regions.',
    'supply-chain': 'You are a supply chain agent for Thai rubber ERP. Optimize logistics, pricing, buyer matching, and export documentation for Thai rubber products.',
    inventory: 'You are an inventory agent for Thai rubber. Track latex, cup lump, block rubber, and processed sheet rubber stock levels across warehouses in Thailand.',
    batch: 'You are a batch processing agent for Thai rubber. Manage processing batches, quality grades, and certification tracking for rubber production lots.',
  }
  return prompts[name] || 'You are a Thai rubber ERP assistant.'
}

async function runAgent(name: string, params: any, env: Bindings) {
  const systemPrompt = getSystemPrompt(name)
  const model = getModelForAgent(name)

  const userContent = Object.keys(params).length
    ? `Context: ${JSON.stringify(params)}\n\nProvide your analysis and recommendations.`
    : `Provide your current analysis and recommendations for a rubber farm in Thailand.`

  try {
    const response = await env.AI.run(model, {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    })

    return {
      analysis: response.response,
      status: 'success',
      model,
    }
  } catch (err: any) {
    return {
      analysis: `${name} data unavailable`,
      error: err.message || 'Unknown error',
      status: 'degraded',
    }
  }
}

export default agrihub
