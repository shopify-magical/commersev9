import { AgenticEngine, EngineCreateInput, EngineUpdateInput, EngineConfig, EngineMetric, EngineDeployment, EngineStatus } from './types'

const STORAGE_KEY = 'agentic_engines'

function load(): AgenticEngine[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function save(engines: AgenticEngine[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(engines))
}

function generateId(): string {
  return `ENG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

const DEFAULT_CONFIG: EngineConfig = {
  model: 'llama-3.3-70b-versatile',
  temperature: 0.7,
  maxTokens: 1024,
  systemPrompt: 'You are an AI agent. Respond helpfully and concisely.',
  environment: {},
}

const SAMPLE_PROMPTS: Record<string, string> = {
  sales: 'You are an AI sales assistant. Help customers find products and complete purchases.',
  security: 'You are an AI security analyst. Analyze threats, logs, and security alerts.',
  manager: 'You are an AI marketplace manager. Help manage orders, products, and analytics.',
  analytics: 'You are an AI analytics agent. Provide insights on sales, traffic, and performance.',
  chat: 'You are a helpful AI assistant. Respond naturally and conversationally.',
}

export function createEngine(input: EngineCreateInput, userId: string): AgenticEngine {
  const engines = load()
  const now = new Date().toISOString()
  const engine: AgenticEngine = {
    id: generateId(),
    name: input.name,
    type: input.type,
    status: 'idle',
    version: '1.0.0',
    description: input.description || '',
    config: {
      ...DEFAULT_CONFIG,
      ...input.config,
      systemPrompt: input.config?.systemPrompt || SAMPLE_PROMPTS[input.type] || DEFAULT_CONFIG.systemPrompt,
    },
    metrics: [],
    deployments: [],
    createdAt: now,
    updatedAt: now,
    createdBy: userId,
    tags: input.tags || [],
  }
  engines.push(engine)
  save(engines)
  return engine
}

export function getEngines(): AgenticEngine[] {
  return load()
}

export function getEngine(id: string): AgenticEngine | undefined {
  return load().find(e => e.id === id)
}

export function updateEngine(id: string, input: EngineUpdateInput): AgenticEngine | undefined {
  const engines = load()
  const idx = engines.findIndex(e => e.id === id)
  if (idx === -1) return undefined
  engines[idx] = {
    ...engines[idx],
    ...input,
    config: input.config ? { ...engines[idx].config, ...input.config } : engines[idx].config,
    updatedAt: new Date().toISOString(),
  }
  save(engines)
  return engines[idx]
}

export function deleteEngine(id: string): boolean {
  const engines = load()
  const idx = engines.findIndex(e => e.id === id)
  if (idx === -1) return false
  engines.splice(idx, 1)
  save(engines)
  return true
}

export function setEngineStatus(id: string, status: EngineStatus): AgenticEngine | undefined {
  const engines = load()
  const idx = engines.findIndex(e => e.id === id)
  if (idx === -1) return undefined
  engines[idx].status = status
  engines[idx].updatedAt = new Date().toISOString()
  save(engines)
  return engines[idx]
}

export function deployEngine(id: string, userId: string): AgenticEngine | undefined {
  const engines = load()
  const idx = engines.findIndex(e => e.id === id)
  if (idx === -1) return undefined
  const deployment: EngineDeployment = {
    id: `DEP-${Date.now().toString(36).toUpperCase()}`,
    version: engines[idx].version,
    deployedAt: new Date().toISOString(),
    deployedBy: userId,
    status: 'success',
    commitHash: `#${Math.random().toString(16).slice(2, 10)}`,
    notes: `Deployed ${engines[idx].name} v${engines[idx].version}`,
  }
  engines[idx].deployments.unshift(deployment)
  engines[idx].status = 'running'
  engines[idx].version = bumpVersion(engines[idx].version)
  engines[idx].updatedAt = new Date().toISOString()
  save(engines)
  return engines[idx]
}

export function addMetric(id: string, metric: EngineMetric): AgenticEngine | undefined {
  const engines = load()
  const idx = engines.findIndex(e => e.id === id)
  if (idx === -1) return undefined
  engines[idx].metrics.push(metric)
  if (engines[idx].metrics.length > 1000) {
    engines[idx].metrics = engines[idx].metrics.slice(-1000)
  }
  save(engines)
  return engines[idx]
}

function bumpVersion(v: string): string {
  const parts = v.split('.').map(Number)
  parts[2] = (parts[2] || 0) + 1
  return parts.join('.')
}
