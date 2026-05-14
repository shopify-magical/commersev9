/**
 * MCP Tools for AGX9 Agentic Engine
 *
 * These tools expose your asi.ts agent pipeline as MCP-compatible tools
 * so external clients (Claude, ChatGPT, custom apps) can call them.
 *
 * Integration options:
 *   A) Merge into your MCP Worker (orb-mcp) — tools live alongside MCP protocol
 *   B) Keep separate — MCP Worker calls asi Worker via HTTP (slightly slower)
 *
 * This file provides both approaches. Pick one.
 *
 * Usage:
 *   Option A: Import into your MCP Worker's main handler
 *   Option B: Import into a dedicated proxy/router in your MCP Worker
 */

// ─── Shared Types ───────────────────────────────────────────────

interface MCPContext {
  env: {
    AI: Ai;
    DB: D1Database;
    VECTOR_INDEX: VectorizeIndex;
    MEMORY_KV: KVNamespace;
    // Add any other bindings your Worker needs
  };
  request?: Request;
}

interface MCPRunResult {
  content: Array<{
    type: 'text';
    text: string;
  }>;
  // For MCP tools that return structured data
  isError?: boolean;
}

// ─── Agent Functions (from asi.ts) ──────────────────────────────

async function runAI(env: MCPContext['env'], messages: { role: string; content: string }[], model = '@cf/meta/llama-3-8b-instruct'): Promise<string> {
  const res = await env.AI.run(model, { messages });
  return res.response;
}

async function runPlanner(task: string, context: any, env: MCPContext['env']): Promise<string> {
  return runAI(env, [
    { role: 'system', content: 'You are a Planner Agent for a Southeast Asian e-commerce marketplace. Break the task into clear, actionable objectives. Consider local market context.' },
    { role: 'user', content: `Task: ${task}\nContext: ${JSON.stringify(context)}` },
  ]);
}

async function runReasoner(plan: string, sensorData: any, env: MCPContext['env']): Promise<string> {
  const prompt = `Plan: ${plan}\nEnvironmental Context: ${JSON.stringify(sensorData)}\n\nSynthesize this data. Weigh constraints, apply logical deduction for the Southeast Asian market context, and provide a comprehensive reasoning path.`;
  return runAI(env, [
    { role: 'system', content: 'You are a Reasoner Agent. Think step-by-step, analyzing market constraints, regional context, and historical patterns deeply.' },
    { role: 'user', content: prompt },
  ], '@cf/meta/llama-3-8b-instruct');
}

async function runAction(reasoning: string, env: MCPContext['env']): Promise<string> {
  return runAI(env, [
    { role: 'system', content: 'You are an Action Agent for a Southeast Asian marketplace. Based on the reasoning path, produce the final decisive output. Be specific and actionable.' },
    { role: 'user', content: `Reasoning: ${reasoning}` },
  ]);
}

async function runEvaluator(task: string, output: string, env: MCPContext['env']): Promise<any> {
  const result = await runAI(env, [
    { role: 'system', content: 'You are a Reward Evaluator. Grade how effectively the output fulfills the original task. Reply ONLY JSON: {"score":0.0-1.0,"feedback":"string","improvement":"string"}' },
    { role: 'user', content: `Task: ${task}\nOutput: ${output}` },
  ]);
  try {
    return JSON.parse(result);
  } catch {
    return { score: 0.5, feedback: 'Evaluation fallback', improvement: 'None' };
  }
}

async function embed(text: string, env: MCPContext['env']): Promise<number[]> {
  const res = await env.AI.run('@cf/baai/bge-large-en-v1.5', { text: [text] });
  return res.data?.[0] ?? [];
}

// ─── MCP Tools ─────────────────────────────────────────────────

/**
 * Full pipeline: Planner → Reasoner → Action → Evaluator
 * Use this when you want agents to run the complete AGX9 flow via MCP.
 */
async function mcp_runFullPipeline(
  args: { task: string; context?: any },
  ctx: MCPContext
): Promise<MCPRunResult> {
  const { task, context = {} } = args;
  if (!task) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing task parameter' }) }], isError: true };
  }

  try {
    const AGENT_TIMEOUT = 8000;

    const plan = await Promise.race([
      runPlanner(task, context, ctx.env),
      new Promise<never>((_, r) => setTimeout(() => r(new Error('planner timeout')), AGENT_TIMEOUT)),
    ]);

    const sensorData = { geo: 'auto', asean: true, memories: [] };

    const reasoning = await Promise.race([
      runReasoner(plan as string, sensorData, ctx.env),
      new Promise<never>((_, r) => setTimeout(() => r(new Error('reasoner timeout')), AGENT_TIMEOUT)),
    ]);

    const output = await Promise.race([
      runAction(reasoning as string, ctx.env),
      new Promise<never>((_, r) => setTimeout(() => r(new Error('action timeout')), AGENT_TIMEOUT)),
    ]);

    const evaluation = (await Promise.race([
      runEvaluator(task, output as string, ctx.env),
      new Promise(() => ({ score: 0, feedback: 'timeout', improvement: 'N/A' })),
    ])) as any;

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          plan,
          reasoning,
          output,
          evaluation,
        }, null, 2),
      }],
    };
  } catch (err: any) {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ error: err.message || 'Pipeline failed' }),
      }],
      isError: true,
    };
  }
}

/**
 * Just the Planner — useful for breaking tasks into steps.
 */
async function mcp_runPlanner(
  args: { task: string; context?: any },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.task) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing task parameter' }) }], isError: true };
  }

  try {
    const plan = await runPlanner(args.task, args.context || {}, ctx.env);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ plan }, null, 2),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Just the Reasoner — feed it a plan + context.
 */
async function mcp_runReasoner(
  args: { plan: string; sensorData?: any },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.plan) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing plan parameter' }) }], isError: true };
  }

  try {
    const reasoning = await runReasoner(args.plan, args.sensorData || {}, ctx.env);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ reasoning }, null, 2),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Just the Action Agent — feed it reasoning.
 */
async function mcp_runAction(
  args: { reasoning: string },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.reasoning) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing reasoning parameter' }) }], isError: true };
  }

  try {
    const output = await runAction(args.reasoning, ctx.env);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ output }, null, 2),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Generate text embeddings.
 */
async function mcp_embed(
  args: { text: string },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.text) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing text parameter' }) }], isError: true };
  }

  try {
    const embedding = await embed(args.text, ctx.env);
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ embedding: embedding.slice(0, 20) + '...', dimensions: embedding.length }),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Store something in agent memory (Vectorize + KV).
 */
async function mcp_memoryStore(
  args: { content: string; tags?: string[]; tenant?: string },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.content) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing content parameter' }) }], isError: true };
  }

  try {
    const embedding = await embed(args.content, ctx.env);
    const id = crypto.randomUUID();
    const tenant = args.tenant || 'default';
    const metadata = {
      content: args.content,
      tags: (args.tags || []).join(','),
      tenant,
      timestamp: new Date().toISOString(),
    };

    if (ctx.env.VECTOR_INDEX) {
      await ctx.env.VECTOR_INDEX.upsert([{ id, values: embedding, metadata }]);
    }
    if (ctx.env.MEMORY_KV) {
      await ctx.env.MEMORY_KV.put(`mem:${tenant}:${id}`, JSON.stringify(metadata));
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, id, tenant }),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Search agent memory.
 */
async function mcp_memorySearch(
  args: { query: string; topK?: number; tenant?: string },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.query) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing query parameter' }) }], isError: true };
  }

  try {
    const embedding = await embed(args.query, ctx.env);

    if (!ctx.env.VECTOR_INDEX) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: 'Vector index not configured' }) }],
        isError: true,
      };
    }

    const results = await ctx.env.VECTOR_INDEX.query(embedding, {
      topK: args.topK || 5,
      returnMetadata: true,
    });

    let matches = results.matches;
    if (args.tenant) {
      matches = matches.filter((m: any) => m.metadata?.tenant === args.tenant);
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          results: matches.map((m: any) => ({
            score: m.score,
            content: m.metadata?.content,
            tags: m.metadata?.tags,
            tenant: m.metadata?.tenant,
          })),
        }, null, 2),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Run a generic AI prompt through the pipeline.
 */
async function mcp_runAI(
  args: { prompt: string; model?: string; system?: string },
  ctx: MCPContext
): Promise<MCPRunResult> {
  if (!args.prompt) {
    return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing prompt parameter' }) }], isError: true };
  }

  try {
    const messages = [
      ...(args.system ? [{ role: 'system' as const, content: args.system }] : []),
      { role: 'user' as const, content: args.prompt },
    ];
    const response = await runAI(ctx.env, messages, args.model || '@cf/meta/llama-3-8b-instruct');
    return {
      content: [{
        type: 'text',
        text: response,
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
      isError: true,
    };
  }
}

/**
 * Get agent pipeline status / health.
 */
async function mcp_getStatus(
  _args: {},
  ctx: MCPContext
): Promise<MCPRunResult> {
  let memoryCount = 0;
  try {
    if (ctx.env.MEMORY_KV) {
      memoryCount = parseInt(await ctx.env.MEMORY_KV.get('asi:memory_count') || '0');
    }
  } catch {}

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        service: 'AGX9 Agentic Engine',
        version: '1.0.0',
        status: 'healthy',
        tools: [
          'runFullPipeline',
          'runPlanner',
          'runReasoner',
          'runAction',
          'embed',
          'memoryStore',
          'memorySearch',
          'runAI',
          'getStatus',
        ],
        memoryCount,
        hasVectorIndex: !!ctx.env.VECTOR_INDEX,
        hasKV: !!ctx.env.MEMORY_KV,
      }, null, 2),
    }],
  };
}

// ─── MCP Server Config ─────────────────────────────────────────

/**
 * Call this from your MCP Worker to register AGX9 tools.
 *
 * Example usage in your orb-mcp Worker:
 *
 * ```typescript
 * import { getMCPRouter } from './agent-tools'
 *
 * export default {
 *   async fetch(request: Request, env: Env) {
 *     const router = getMCPRouter()
 *     return router.handle(request, { env })
 *   }
 * }
 * ```
 *
 * Or call individual tools from your existing MCP server handler.
 */
export function getMCPRouter() {
  // This is a simplified MCP tool registry.
  // Adapt to your MCP protocol implementation.
  return {
    tools: {
      'agi_run_full_pipeline': mcp_runFullPipeline,
      'agi_run_planner': mcp_runPlanner,
      'agi_run_reasoner': mcp_runReasoner,
      'agi_run_action': mcp_runAction,
      'agi_embed': mcp_embed,
      'agi_memory_store': mcp_memoryStore,
      'agi_memory_search': mcp_memorySearch,
      'agi_run_ai': mcp_runAI,
      'agi_status': mcp_getStatus,
    },
    descriptions: {
      'agi_run_full_pipeline': 'Run the complete AGX9 agent pipeline (Planner → Reasoner → Action → Evaluator) with 8s timeout per step.',
      'agi_run_planner': 'Break a task into actionable steps using the Planner Agent.',
      'agi_run_reasoner': 'Synthesize a plan with environmental context using the Reasoner Agent.',
      'agi_run_action': 'Produce a decisive, actionable output from reasoning using the Action Agent.',
      'agi_embed': 'Generate a vector embedding for any text using bge-large-en-v1.5.',
      'agi_memory_store': 'Store content in the agent memory lattice (Vectorize + KV), tagged by tenant.',
      'agi_memory_search': 'Search agent memory by semantic similarity, optionally filtered by tenant.',
      'agi_run_ai': 'Run a single AI inference through the configured LLM.',
      'agi_status': 'Get agent engine health, available tools, and memory statistics.',
    },
  }
}

// ─── Option B: HTTP Client to call asi.ts Worker ────────────────

/**
 * If your MCP Worker is separate from the asi Worker,
 * use this to forward tool calls via HTTP.
 */
export async function callAgentAPI(
  tool: string,
  args: any,
  asiUrl: string = 'http://localhost:8787'
): Promise<any> {
  const res = await fetch(`${asiUrl}/asi/${tool}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  return res.json();
}