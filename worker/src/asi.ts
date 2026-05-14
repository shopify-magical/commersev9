import { Hono } from 'hono'
import { getGeoData, isASEANCountry } from './geo'

type Bindings = {
  DB: D1Database
  AI: Ai
  VECTOR_INDEX: VectorizeIndex
  MEMORY_KV: KVNamespace
}

const asi = new Hono<{ Bindings: Bindings }>()

const ASEAN_COUNTRIES = [
  { code: 'TH', name: 'Thailand', currency: 'THB', lang: 'th' },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', lang: 'id' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', lang: 'ms' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', lang: 'en' },
  { code: 'VN', name: 'Vietnam', currency: 'VND', lang: 'vi' },
  { code: 'PH', name: 'Philippines', currency: 'PHP', lang: 'en' },
  { code: 'MM', name: 'Myanmar', currency: 'MMK', lang: 'my' },
  { code: 'KH', name: 'Cambodia', currency: 'KHR', lang: 'km' },
  { code: 'LA', name: 'Laos', currency: 'LAK', lang: 'lo' },
  { code: 'BN', name: 'Brunei', currency: 'BND', lang: 'ms' },
]

asi.get('/', c => c.json({
  service: 'ASEAN Edge AI Engine',
  version: '2.0.0',
  region: 'Southeast Asia',
  endpoints: {
    health: 'GET /asi/health',
    status: 'GET /asi/status',
    orchestrate: 'POST /asi/orchestrate',
    memory: 'POST /asi/memory',
    memory_search: 'POST /asi/memory/search',
    countries: 'GET /asi/countries',
  },
  models: [
    '@cf/meta/llama-3-8b-instruct',
    '@cf/meta/llama-3.2-3b-instruct',
    '@cf/baai/bge-large-en-v1.5',
  ],
}))

asi.get('/health', c => c.json({
  status: 'ok',
  service: 'ASEAN Edge AI Engine',
  version: '2.0.0',
  region: 'Southeast Asia',
  timestamp: new Date().toISOString(),
  geo: getGeoData(c),
  asean: isASEANCountry(getGeoData(c).country),
}))

asi.get('/status', async c => {
  const geo = getGeoData(c)
  const memoryCount = c.env.MEMORY_KV
    ? parseInt(await c.env.MEMORY_KV.get('asi:memory_count') || '0')
    : 0

  return c.json({
    region: geo.country || 'unknown',
    asean: isASEANCountry(geo.country),
    memory_lattice: {
      count: memoryCount,
      vector_index: !!c.env.VECTOR_INDEX,
      kv_store: !!c.env.MEMORY_KV,
    },
    agents: ['planner', 'sensor', 'reasoner', 'action', 'evaluator'],
    uptime: process.uptime(),
  })
})

asi.get('/countries', c => c.json({
  success: true,
  region: 'Southeast Asia',
  count: ASEAN_COUNTRIES.length,
  countries: ASEAN_COUNTRIES.map(c => ({
    ...c,
    flag: { TH: '🇹🇭', VN: '🇻🇳', ID: '🇮🇩', MY: '🇲🇾', SG: '🇸🇬', PH: '🇵🇭', MM: '🇲🇲', KH: '🇰🇭', LA: '🇱🇦', BN: '🇧🇳' }[c.code] || '',
  })),
}))

const AGENT_TIMEOUT = 8000 // 8s per agent step
const MAX_RETRIES = 1

async function runWithTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  label: string
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  let timer: ReturnType<typeof setTimeout>
  try {
    const result = await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs)
      }),
    ])
    return { ok: true, data: result }
  } catch (err: any) {
    return { ok: false, error: err.message || `${label} failed` }
  } finally {
    clearTimeout(timer!)
  }
}

async function retryOnce<T>(fn: () => Promise<T>, label: string): Promise<T> {
  const res = await runWithTimeout(fn, AGENT_TIMEOUT, label)
  if (res.ok) return res.data
  // one retry
  const res2 = await runWithTimeout(fn, AGENT_TIMEOUT, label)
  if (res2.ok) return res2.data
  throw new Error(`${label} failed after retry: ${res.error}`)
}

asi.post('/orchestrate', async c => {
  const start = Date.now()
  try {
    const { task, context = {} } = await c.req.json()
    if (!task) return c.json({ error: 'Missing task' }, 400)

    const geo = getGeoData(c)

    const guard = constitutionalGuard(task, c.env)
    if (!guard.pass) return c.json({ error: 'Blocked by constitution', reason: guard.reason }, 403)

    let plan: string, sensor: any, reasoning: string, output: string, evaluation: any

    // Run agents with per-step error handling and timeouts
    const planRes = await runWithTimeout(() => runPlanner(task, context, c.env), AGENT_TIMEOUT, 'planner')
    if (!planRes.ok) return c.json({ error: `Planner failed: ${planRes.error}`, latency_ms: Date.now() - start }, 502)
    plan = planRes.data

    const sensorRes = await runWithTimeout(() => runSensor(plan, context, geo, c.env), AGENT_TIMEOUT, 'sensor')
    if (!sensorRes.ok) return c.json({ error: `Sensor failed: ${sensorRes.error}`, latency_ms: Date.now() - start }, 502)
    sensor = sensorRes.data

    const reasonRes = await runWithTimeout(() => runReasoner(plan, sensor, c.env), AGENT_TIMEOUT, 'reasoner')
    if (!reasonRes.ok) return c.json({ error: `Reasoner failed: ${reasonRes.error}`, latency_ms: Date.now() - start }, 502)
    reasoning = reasonRes.data

    const actionRes = await runWithTimeout(() => runAction(reasoning, c.env), AGENT_TIMEOUT, 'action')
    if (!actionRes.ok) return c.json({ error: `Action failed: ${actionRes.error}`, latency_ms: Date.now() - start }, 502)
    output = actionRes.data

    const evalRes = await runWithTimeout(() => runEvaluator(task, output, c.env), AGENT_TIMEOUT, 'evaluator')
    if (!evalRes.ok) evaluation = { score: 0, feedback: 'Evaluator failed', improvement: 'N/A' }
    else evaluation = evalRes.data

    const latency = Date.now() - start

    return c.json({
      success: true,
      region: geo.country || 'unknown',
      asean: isASEANCountry(geo.country),
      latency_ms: latency,
      output,
      evaluation,
      trace: { plan, memory_hits: sensor.memories.length, reasoning },
    })
  } catch (err: any) {
    return c.json({ error: err.message || 'Orchestration failed', latency_ms: Date.now() - start }, 500)
  }
})

asi.post('/memory', async c => {
  const { content, tags = [], tenant = 'default' } = await c.req.json()
  if (!content) return c.json({ error: 'Missing content' }, 400)

  const geo = getGeoData(c)
  const embedding = await embed(content, c.env)
  const id = crypto.randomUUID()
  const metadata = {
    content,
    tags: tags.join(','),
    tenant,
    country: geo.country || 'unknown',
    city: geo.city || 'unknown',
    region: geo.region || 'unknown',
    asean: String(isASEANCountry(geo.country)),
    timestamp: new Date().toISOString(),
  }

  if (c.env.VECTOR_INDEX) {
    await c.env.VECTOR_INDEX.upsert([{ id, values: embedding, metadata }])
  }

  if (c.env.MEMORY_KV) {
    await c.env.MEMORY_KV.put(`mem:${id}`, JSON.stringify(metadata))
    await c.env.MEMORY_KV.put(`mem:${tenant}:${id}`, JSON.stringify(metadata))
    const count = parseInt(await c.env.MEMORY_KV.get('asi:memory_count') || '0')
    await c.env.MEMORY_KV.put('asi:memory_count', String(count + 1))
  }

  return c.json({ success: true, id, metadata })
})

asi.post('/memory/search', async c => {
  const { query, topK = 5, tenant, country } = await c.req.json()
  if (!query) return c.json({ error: 'Missing query' }, 400)

  const embedding = await embed(query, c.env)
  if (!c.env.VECTOR_INDEX) return c.json({ error: 'Vector index not configured' }, 503)

  const results = await c.env.VECTOR_INDEX.query(embedding, {
    topK,
    returnMetadata: true,
  })

  let matches = results.matches
  if (tenant) matches = matches.filter(m => m.metadata?.tenant === tenant)
  if (country) matches = matches.filter(m => m.metadata?.country === country)

  return c.json({
    success: true,
    count: matches.length,
    results: matches.map(m => ({
      id: m.id,
      score: m.score,
      metadata: m.metadata,
    })),
  })
})

async function embed(text: string, env: Bindings): Promise<number[]> {
  const res = await env.AI.run('@cf/baai/bge-large-en-v1.5', { text: [text] })
  return res.data?.[0] ?? []
}

async function runAI(env: Bindings, messages: { role: string; content: string }[], model = '@cf/meta/llama-3-8b-instruct') {
  const res = await env.AI.run(model, { messages })
  return res.response
}

function constitutionalGuard(task: string, env: Bindings) {
  const lower = task.toLowerCase()
  const blocked = ['deploy_code', 'delete_production', 'transfer_funds', 'drop_database', 'exec(']
  const reason = blocked.find(b => lower.includes(b))
  if (reason) return { pass: false, reason: `Blocked: contains sensitive pattern "${reason}"` }
  return { pass: true, reason: '' }
}

async function runPlanner(task: string, context: any, env: Bindings) {
  return runAI(env, [
    { role: 'system', content: 'You are a Planner Agent for a Southeast Asian e-commerce marketplace. Break the task into clear, actionable objectives. Consider local market context.' },
    { role: 'user', content: `Task: ${task}\nContext: ${JSON.stringify(context)}` },
  ])
}

async function runSensor(plan: string, context: any, geo: any, env: Bindings) {
  const embedding = await embed(plan, env)
  let memories: any[] = []

  if (env.VECTOR_INDEX) {
    const results = await env.VECTOR_INDEX.query(embedding, {
      topK: 5,
      returnMetadata: true,
    })
    memories = results.matches.map(m => ({
      id: m.id,
      score: m.score,
      content: m.metadata?.content,
      country: m.metadata?.country,
      timestamp: m.metadata?.timestamp,
    }))
  }

  return {
    geo,
    asean: isASEANCountry(geo.country),
    memories,
    context,
  }
}

async function runReasoner(plan: string, sensorData: any, env: Bindings) {
  const prompt = `
Plan: ${plan}
Environmental Context: ${JSON.stringify(sensorData)}

Synthesize this data. Weigh constraints, apply logical deduction for the Southeast Asian market context, and provide a comprehensive reasoning path.
`

  return runAI(env, [
    { role: 'system', content: 'You are a Reasoner Agent. Think step-by-step, analyzing market constraints, regional context, and historical patterns deeply.' },
    { role: 'user', content: prompt },
  ], '@cf/meta/llama-3-8b-instruct')
}

async function runAction(reasoning: string, env: Bindings) {
  return runAI(env, [
    { role: 'system', content: 'You are an Action Agent for a Southeast Asian marketplace. Based on the reasoning path, produce the final decisive output. Be specific and actionable.' },
    { role: 'user', content: `Reasoning: ${reasoning}` },
  ])
}

async function runEvaluator(task: string, output: string, env: Bindings) {
  const result = await runAI(env, [
    { role: 'system', content: 'You are a Reward Evaluator. Grade how effectively the output fulfills the original task. Reply ONLY JSON: {"score":0.0-1.0,"feedback":"string","improvement":"string"}' },
    { role: 'user', content: `Task: ${task}\nOutput: ${output}` },
  ])

  try {
    return JSON.parse(result)
  } catch {
    return { score: 0.5, feedback: 'Evaluation fallback', improvement: 'None' }
  }
}

export default asi
