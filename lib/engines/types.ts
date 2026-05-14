export type EngineStatus = 'idle' | 'deploying' | 'running' | 'stopped' | 'failed' | 'decommissioned'
export type EngineType = 'chat' | 'analytics' | 'security' | 'sales' | 'manager' | 'custom'
export type MetricWindow = '1m' | '5m' | '15m' | '1h' | '24h'

export interface EngineConfig {
  model: string
  temperature: number
  maxTokens: number
  systemPrompt: string
  environment: Record<string, string>
}

export interface EngineMetric {
  timestamp: string
  cpu: number
  memory: number
  requestsPerMin: number
  avgLatencyMs: number
  errorRate: number
  tokenUsage: number
}

export interface EngineDeployment {
  id: string
  version: string
  deployedAt: string
  deployedBy: string
  status: 'success' | 'failed' | 'rolling'
  commitHash: string
  notes: string
}

export interface AgenticEngine {
  id: string
  name: string
  type: EngineType
  status: EngineStatus
  version: string
  description: string
  config: EngineConfig
  metrics: EngineMetric[]
  deployments: EngineDeployment[]
  createdAt: string
  updatedAt: string
  createdBy: string
  tags: string[]
}

export interface EngineCreateInput {
  name: string
  type: EngineType
  description?: string
  config?: Partial<EngineConfig>
  tags?: string[]
}

export interface EngineUpdateInput {
  name?: string
  description?: string
  config?: Partial<EngineConfig>
  tags?: string[]
}
