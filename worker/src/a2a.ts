import { Hono } from 'hono'
import { AGENT_CARD } from './ucp'

type Bindings = { DB: D1Database; AI: Ai; VECTOR_INDEX: VectorizeIndex; MEMORY_KV: KVNamespace }

const app = new Hono<{ Bindings: Bindings }>()

interface Task {
  id: string
  status: 'pending' | 'working' | 'completed' | 'failed' | 'cancelled'
  type: string
  sender: { agentId: string; url?: string }
  recipient: { agentId: string }
  payload: any
  result?: any
  error?: string
  createdAt: string
  updatedAt: string
}

const tasks = new Map<string, Task>()

function rpc(id: string | null, result?: any, error?: any) {
  const msg: any = { jsonrpc: '2.0' }
  if (id) msg.id = id
  if (error) msg.error = { code: error.code || -32000, message: error.message || 'Server error' }
  if (result !== undefined) msg.result = result
  return msg
}

// ── Agent Registry ──
const agents = new Map<string, { name: string; skills: string[]; handler: (task: Task) => Promise<any> }>()

function registerAgent(
  id: string,
  name: string,
  skills: string[],
  handler: (task: Task) => Promise<any>,
) {
  agents.set(id, { name, skills, handler })
}

// ── A2A Task Endpoints ──

app.post('/a2a/tasks/send', async c => {
  try {
    const body: any = await c.req.json()

    if (body.jsonrpc !== '2.0') {
      return c.json(rpc(body?.id, null, { code: -32600, message: 'Not a valid JSON-RPC 2.0 request' }))
    }

    const params = body.params || {}
    const taskType = params.type || 'generic'
    const recipientId = params.recipient?.agentId
    const sender = params.sender || { agentId: 'unknown' }

    if (!recipientId) {
      return c.json(rpc(body.id, null, { code: -32602, message: 'Missing recipient.agentId' }))
    }

    const agent = agents.get(recipientId)
    if (!agent) {
      return c.json(rpc(body.id, null, {
        code: -32001,
        message: `Agent '${recipientId}' not found`,
        data: { availableAgents: [...agents.keys()] },
      }))
    }

    const task: Task = {
      id: `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'working',
      type: taskType,
      sender: { agentId: sender.agentId, url: sender.url },
      recipient: { agentId: recipientId },
      payload: params.payload || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    tasks.set(task.id, task)

    try {
      const result = await agent.handler(task)
      task.status = 'completed'
      task.result = result
      task.updatedAt = new Date().toISOString()
      return c.json(rpc(body.id, { taskId: task.id, status: task.status, result }))
    } catch (err: any) {
      task.status = 'failed'
      task.error = err.message
      task.updatedAt = new Date().toISOString()
      return c.json(rpc(body.id, { taskId: task.id, status: task.status, error: err.message }))
    }
  } catch (err: any) {
    return c.json(rpc(null, null, { code: -32700, message: 'Parse error', detail: err.message }))
  }
})

app.get('/a2a/tasks/:id', c => {
  const task = tasks.get(c.req.param('id'))
  if (!task) return c.json({ error: 'Task not found' }, 404)
  return c.json({ taskId: task.id, status: task.status, result: task.result, error: task.error })
})

app.post('/a2a/tasks/:id/cancel', c => {
  const task = tasks.get(c.req.param('id'))
  if (!task) return c.json({ error: 'Task not found' }, 404)
  if (task.status === 'completed') return c.json({ error: 'Task already completed' }, 400)
  task.status = 'cancelled'
  task.updatedAt = new Date().toISOString()
  return c.json({ taskId: task.id, status: task.status })
})

app.post('/a2a/notifications', c => {
  return c.json({ success: true, message: 'Notification received (stub)' })
})

// ── Agent Discovery ──

app.get('/a2a/agents', c => {
  return c.json({
    count: agents.size,
    agents: [...agents.entries()].map(([id, a]) => ({
      id,
      name: a.name,
      skills: a.skills,
    })),
  })
})

app.get('/a2a/agents/:id', c => {
  const agent = agents.get(c.req.param('id'))
  if (!agent) return c.json({ error: 'Agent not found' }, 404)
  return c.json({ id: c.req.param('id'), name: agent.name, skills: agent.skills })
})

// ── Agent Handshake ──

app.post('/a2a/handshake', async c => {
  const body: any = await c.req.json()
  const remoteCard = body.agentCard
  const remoteSkills = body.skills || []

  const common = AGENT_CARD.skills
    .filter(s => remoteSkills.includes(s.id))
    .map(s => s.id)

  return c.json({
    success: true,
    handshake: 'accepted',
    localAgent: {
      name: AGENT_CARD.metadata.name,
      skills: AGENT_CARD.skills.map(s => s.id),
    },
    commonCapabilities: common,
    endpoint: '/a2a/tasks/send',
  })
})

export { registerAgent, agents, Task, tasks }
export default app
