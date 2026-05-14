/**
 * MCP Server Integration for AGX9 Agentic Engine
 *
 * This file shows how to wire the AGX9 agent tools into your
 * orb-mcp Worker so external MCP clients can use your agent pipeline.
 *
 * Place this in your MCP Worker project alongside your existing handler.
 */

import { Hono } from 'hono'
import { getMCPRouter, callAgentAPI } from './agent-mcp-tools'

type MCPEnv = {
  AI: Ai
  DB: D1Database
  VECTOR_INDEX: VectorizeIndex
  MEMORY_KV: KVNamespace
  // Ensure these match your wrangler.toml bindings
}

const app = new Hono<{ Bindings: MCPEnv }>()

// ─── Approach A: Direct Integration ───────────────────────────
// Import the agent functions directly into your MCP Worker.
// Best when MCP Worker and Agent Worker are the same project.

const agentTools = getMCPRouter()

// MCP JSON-RPC protocol handler
app.post('/mcp', async (c) => {
  const env = c.env as MCPEnv
  const body = await c.req.json()
  const { method, params, id } = body as {
    method: string
    params?: Record<string, unknown>
    id?: number | string
  }

  // List available tools (for MCP discovery)
  if (method === 'tools/list') {
    const tools = Object.entries(agentTools.descriptions).map(([name, description]) => ({
      name,
      description,
      inputSchema: {
        type: 'object',
        properties: getToolParams(name),
      },
    }))
    return c.json({ jsonrpc: '2.0', result: { tools }, id })
  }

  // Call a specific tool
  if (method?.startsWith('agi_')) {
    const toolFn = (agentTools.tools as any)[method]
    if (!toolFn) {
      return c.json({
        jsonrpc: '2.0',
        error: { code: -32601, message: `Unknown tool: ${method}` },
        id,
      })
    }

    try {
      const result = await toolFn(params, { env })
      return c.json({
        jsonrpc: '2.0',
        result: { ...result, id },
      })
    } catch (err: any) {
      return c.json({
        jsonrpc: '2.0',
        error: { code: -32603, message: err.message || 'Tool execution failed' },
        id,
      })
    }
  }

  // Fallback
  return c.json({
    jsonrpc: '2.0',
    error: { code: -32600, message: 'Invalid request' },
    id,
  })
})

// Health check
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    service: 'AGX9 MCP Server',
    tools: Object.keys(agentTools.tools),
  })
})

export default app

// ─── Helper: Get expected params for each tool ─────────────────

function getToolParams(toolName: string): Record<string, any> {
  const params: Record<string, any> = {
    agi_run_full_pipeline: {
      type: 'object',
      properties: {
        task: { type: 'string', description: 'The task to run through the full agent pipeline' },
        context: { type: 'object', description: 'Optional context for the task' },
      },
      required: ['task'],
    },
    agi_run_planner: {
      type: 'object',
      properties: {
        task: { type: 'string', description: 'Task to plan' },
        context: { type: 'object', description: 'Optional context' },
      },
      required: ['task'],
    },
    agi_run_reasoner: {
      type: 'object',
      properties: {
        plan: { type: 'string', description: 'The plan to reason about' },
        sensorData: { type: 'object', description: 'Sensor/environmental data' },
      },
      required: ['plan'],
    },
    agi_run_action: {
      type: 'object',
      properties: {
        reasoning: { type: 'string', description: 'Reasoning output to act on' },
      },
      required: ['reasoning'],
    },
    agi_embed: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to embed' },
      },
      required: ['text'],
    },
    agi_memory_store: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Content to store' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags' },
        tenant: { type: 'string', description: 'Tenant ID (default: "default")' },
      },
      required: ['content'],
    },
    agi_memory_search: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        topK: { type: 'number', description: 'Number of results (default: 5)' },
        tenant: { type: 'string', description: 'Filter by tenant' },
      },
      required: ['query'],
    },
    agi_run_ai: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'The prompt to send to the AI' },
        model: { type: 'string', description: 'Model ID (default: llama-3-8b-instruct)' },
        system: { type: 'string', description: 'Optional system prompt' },
      },
      required: ['prompt'],
    },
    agi_status: {
      type: 'object',
      properties: {},
      required: [],
    },
  }
  return params[toolName] || { type: 'object', properties: {} }
}


// ─── Approach B: HTTP Bridge (Separate Workers) ───────────────
// If your MCP Worker is separate from the Agent Worker,
// use this pattern instead of Approach A.

const ASI_URL = 'http://localhost:8787' // or your deployed Worker URL

const appBridge = new Hono<{ Bindings: MCPEnv }>()

appBridge.post('/mcp', async (c) => {
  const body = await c.req.json()
  const { method, params, id } = body as {
    method: string
    params?: Record<string, unknown>
    id?: number | string
  }

  // Map MCP tool names to asi.ts endpoints
  const toolMap: Record<string, { endpoint: string; method: string }> = {
    'agi_run_full_pipeline': { endpoint: '/asi/orchestrate', method: 'POST' },
    'agi_run_planner': { endpoint: '/asi/orchestrate', method: 'POST' }, // Simplified
    'agi_run_ai': { endpoint: '/asi/orchestrate', method: 'POST' },
    'agi_embed': { endpoint: '/asi/memory', method: 'POST' },
    'agi_memory_store': { endpoint: '/asi/memory', method: 'POST' },
    'agi_memory_search': { endpoint: '/asi/memory/search', method: 'POST' },
    'agi_status': { endpoint: '/asi/status', method: 'GET' },
  }

  const mapping = toolMap[method]
  if (!mapping) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32601, message: `Unknown tool: ${method}` },
      id,
    })
  }

  try {
    const response = await fetch(`${ASI_URL}${mapping.endpoint}`, {
      method: mapping.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    const data = await response.json()
    return c.json({ jsonrpc: '2.0', result: data, id })
  } catch (err: any) {
    return c.json({
      jsonrpc: '2.0',
      error: { code: -32603, message: err.message },
      id,
    })
  }
})

export { appBridge }