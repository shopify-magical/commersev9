import { NextResponse } from 'next/server'

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions'
const HANA_API = process.env.HANA_API || 'https://hana-ai-api.aekbuffalo.workers.dev'
const SELENA_API = process.env.SELENA_API || 'https://selena-gateway.sv9.workers.dev'

const SYSTEM_PROMPT = `You are MicroCyclops — the AI brain of ASEAN Marketplace, a cross-border e-commerce platform.

CAPABILITIES (you can CALL TOOLS to get real data, never make up data):
- Products: browse, search by keyword, check stock
- Orders: list, track, update status
- Security: view alerts and metrics
- Floral: browse flower/plant catalog (Thai + English) via HANA
- Deals: find discounts and sales via Selena
- User profile: get current user info
- Multi-currency: THB, IDR, MYR, SGD, VND, PHP
- ASEAN: all 10 Southeast Asian countries

When you receive data from a tool, format it nicely for the user.
For lists of items, use short structured text (not code blocks).
For Thai language users, respond in Thai.`

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: 'Search marketplace products by keyword or query text.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keyword or phrase' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_vendors',
      description: 'List all vendors/sellers on the marketplace.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_products',
      description: 'List marketplace products. Optionally filter by category or vendor.',
      parameters: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'Category filter (e.g. "floral", "food", "electronics")' },
          vendor: { type: 'string', description: 'Vendor ID to filter by' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_orders',
      description: 'List marketplace orders with optional status or vendor filter.',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', description: 'Filter by status (pending, paid, processing, shipped, delivered, cancelled)' },
          vendor: { type: 'string', description: 'Vendor ID to filter by' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_order_status',
      description: 'Update an order status (e.g. mark as paid, shipped, delivered).',
      parameters: {
        type: 'object',
        properties: {
          orderId: { type: 'string', description: 'Order ID' },
          status: { type: 'string', description: 'New status (paid, processing, shipped, delivered, cancelled)' },
        },
      },
      required: ['orderId', 'status'],
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_security_alerts',
      description: 'View recent security alerts and threats.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_security_metrics',
      description: 'View security dashboard metrics.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_floral_products',
      description: 'Browse floral products from HANA catalog (flowers, bouquets, plants). Supports Thai language queries.',
      parameters: {
        type: 'object',
        properties: {
          type: { type: 'string', description: 'Product type: "floral" for flowers, "product" for plants' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_deals',
      description: 'Find deals, discounts, and sales from Shopify and Shopee.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Product category or search term for deals' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_engines',
      description: 'List AI engines and their status.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_current_user',
      description: 'Get the current authenticated user profile, including role and linked vendor info if they are a seller. Call this when the user asks about "my account", "my profile", or vendor-specific questions.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_product',
      description: 'Create a new product in the marketplace inventory. Only VENDOR and SUPER_ADMIN roles can create products.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Product name' },
          price: { type: 'number', description: 'Product price' },
          description: { type: 'string', description: 'Product description' },
          currency: { type: 'string', description: 'Currency code (THB, USD, SGD, etc.)' },
          category: { type: 'string', description: 'Product category (floral, food, electronics, etc.)' },
          vendorId: { type: 'string', description: 'Vendor ID. Defaults to the current user\'s vendor if available.' },
          stock: { type: 'number', description: 'Initial stock quantity' },
          certified: { type: 'boolean', description: 'Whether the product is blockchain certified' },
        },
        required: ['name', 'price'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_delivery_options',
      description: 'Calculate available shipping methods, costs, and estimated delivery times for a destination.',
      parameters: {
        type: 'object',
        properties: {
          destCountry: { type: 'string', description: 'Destination country code (TH, SG, MY, ID, VN, PH, etc.)' },
          weightKg: { type: 'number', description: 'Total package weight in kilograms' },
          originCountry: { type: 'string', description: 'Origin country code (default: TH)' },
          destProvince: { type: 'string', description: 'Destination province/state' },
          destCity: { type: 'string', description: 'Destination city' },
          lengthCm: { type: 'number', description: 'Package length in cm' },
          widthCm: { type: 'number', description: 'Package width in cm' },
          heightCm: { type: 'number', description: 'Package height in cm' },
          declaredValue: { type: 'number', description: 'Declared value for insurance' },
        },
        required: ['destCountry', 'weightKg'],
      },
    },
  },
]

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''

function buildQueryString(params: Record<string, string | undefined>): string {
  const qs = Object.entries(params)
    .filter(([_, v]) => v)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`)
    .join('&')
  return qs ? `?${qs}` : ''
}

async function callTool(name: string, args: Record<string, unknown>, ctx: UserContext): Promise<unknown> {
  try {
    switch (name) {
      case 'get_products': {
        const qs = buildQueryString({
          category: args.category as string,
          vendor_id: (args.vendor as string) || ctx.vendorId,
        })
        const res = await fetch(`${API_BASE}/api/products${qs}`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.products || []
      }
      case 'get_orders': {
        const qs = buildQueryString({
          status: args.status as string,
          vendor_id: (args.vendor as string) || ctx.vendorId,
        })
        const res = await fetch(`${API_BASE}/api/orders${qs}`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.orders || []
      }
      case 'update_order_status': {
        const res = await fetch(`${API_BASE}/api/orders/${args.orderId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: args.status }),
        })
        if (!res.ok) return { error: `API returned ${res.status}` }
        return await res.json()
      }
      case 'get_security_alerts': {
        const res = await fetch(`${API_BASE}/api/security/alerts`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        return await res.json()
      }
      case 'get_security_metrics': {
        const res = await fetch(`${API_BASE}/api/security/metrics`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        return await res.json()
      }
      case 'get_floral_products': {
        const qs = args.type ? `?type=${args.type}` : ''
        const res = await fetch(`${HANA_API}/api/products${qs}`)
        if (!res.ok) return { error: `HANA API returned ${res.status}` }
        const data = await res.json()
        return data.products || []
      }
      case 'search_products': {
        const qs = args.query ? `?search=${encodeURIComponent(args.query as string)}` : ''
        const res = await fetch(`${API_BASE}/api/products${qs}`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.products || []
      }
      case 'get_vendors': {
        const res = await fetch(`${API_BASE}/api/products/vendors`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.vendors || []
      }
      case 'get_deals': {
        const res = await fetch(`${SELENA_API}/agent/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ request: `find deals on ${args.query || 'products'}` }),
        })
        if (!res.ok) return { error: `Selena API returned ${res.status}` }
        return await res.json()
      }
      case 'get_engines': {
        const res = await fetch(`${API_BASE}/api/engines`)
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.engines || []
      }
      case 'get_current_user': {
        return ctx.userId ? {
          userId: ctx.userId,
          name: ctx.userName,
          role: ctx.userRole,
          country: ctx.userCountry,
          tenantId: ctx.tenantId,
          vendorId: ctx.vendorId,
          authenticated: true,
        } : { authenticated: false }
      }
      case 'create_product': {
        if (ctx.userRole !== 'VENDOR' && ctx.userRole !== 'SUPER_ADMIN') {
          return { error: 'Only vendors can create products. Your role is ' + ctx.userRole }
        }
        const res = await fetch(`${API_BASE}/api/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: args.name,
            price: args.price,
            description: args.description || '',
            currency: args.currency || 'THB',
            category: args.category || '',
            vendorId: args.vendorId || ctx.vendorId || 'vendor-agri',
            stock: args.stock || 0,
            certified: args.certified || false,
          }),
        })
        if (!res.ok) return { error: `API returned ${res.status}` }
        return await res.json()
      }
      case 'get_delivery_options': {
        const res = await fetch(`${API_BASE}/api/delivery/rates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            destCountry: args.destCountry,
            weightKg: args.weightKg,
            originCountry: args.originCountry || 'TH',
            destProvince: args.destProvince || '',
            destCity: args.destCity || '',
            lengthCm: args.lengthCm || 0,
            widthCm: args.widthCm || 0,
            heightCm: args.heightCm || 0,
            declaredValue: args.declaredValue || 0,
          }),
        })
        if (!res.ok) return { error: `API returned ${res.status}` }
        const data = await res.json()
        return data.rates || []
      }
      default:
        return { error: `Unknown tool: ${name}` }
    }
  } catch {
    return { error: `Tool ${name} failed — network or parse error` }
  }
}

interface UserContext {
  userId: string
  userName: string
  userRole: string
  userCountry: string
  tenantId: string
  vendorId: string
}

async function resolveVendorId(userId: string): Promise<string> {
  if (!API_BASE) return ''
  try {
    const res = await fetch(`${API_BASE}/api/products/vendors?owner_id=${encodeURIComponent(userId)}`)
    if (!res.ok) return ''
    const data = await res.json()
    if (data.vendors?.[0]?.id) return data.vendors[0].id
    return ''
  } catch {
    return ''
  }
}

function buildUserContext(ctx: UserContext): string {
  if (!ctx.userId) {
    return '\n\nUSER CONTEXT:\n- Authenticated: no (guest)'
  }
  let s = `\n\nUSER CONTEXT:\n- Name: ${ctx.userName}\n- Role: ${ctx.userRole}\n- Country: ${ctx.userCountry}\n- Authenticated: yes`
  if (ctx.vendorId) s += `\n- Vendor ID: ${ctx.vendorId}`
  s += `\n\nWhen the user is a VENDOR and asks about "my" products or orders, use their Vendor ID to filter automatically.`
  return s
}

export async function POST(request: Request) {
  try {
    const { messages } = await request.json()
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages array is required' }, { status: 400 })
    }

    const h = request.headers
    const ctx: UserContext = {
      userId: h.get('x-user-id') || '',
      userName: h.get('x-user-name') || '',
      userRole: h.get('x-user-role') || '',
      userCountry: h.get('x-user-country') || '',
      tenantId: h.get('x-user-tenant-id') || '',
      vendorId: '',
    }

    if (ctx.userId && ctx.userRole === 'VENDOR') {
      ctx.vendorId = await resolveVendorId(ctx.userId)
    }

    const systemPrompt = SYSTEM_PROMPT + buildUserContext(ctx)

    const fullMessages = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ]

    const initRes = await fetch(GROQ_API, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: fullMessages,
        tools: TOOLS,
        tool_choice: 'auto',
        temperature: 0.7,
        max_tokens: 1024,
        stream: false,
      }),
    })

    if (!initRes.ok) {
      const err = await initRes.text()
      return NextResponse.json({ error: `Groq API error: ${err}` }, { status: initRes.status })
    }

    const initData = await initRes.json()
    const choice = initData.choices?.[0]
    const toolCalls = choice?.message?.tool_calls

    if (toolCalls && toolCalls.length > 0) {
      const toolResults = await Promise.all(
        toolCalls.map(async (tc: { id: string; function: { name: string; arguments: string } }) => {
          const args = JSON.parse(tc.function.arguments || '{}')
          const result = await callTool(tc.function.name, args, ctx)
          return {
            role: 'tool' as const,
            tool_call_id: tc.id,
            content: JSON.stringify(result),
          }
        })
      )

      const toolMessages = [
        ...fullMessages,
        choice.message,
        ...toolResults,
      ]

      const streamRes = await fetch(GROQ_API, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: toolMessages,
          temperature: 0.7,
          max_tokens: 2048,
          stream: true,
        }),
      })

      if (!streamRes.ok) {
        const err = await streamRes.text()
        return NextResponse.json({ error: `Groq API error: ${err}` }, { status: streamRes.status })
      }

      return new Response(streamRes.body, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      })
    }

    const streamRes = await fetch(GROQ_API, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: fullMessages,
        temperature: 0.7,
        max_tokens: 2048,
        stream: true,
      }),
    })

    if (!streamRes.ok) {
      const err = await streamRes.text()
      return NextResponse.json({ error: `Groq API error: ${err}` }, { status: streamRes.status })
    }

    return new Response(streamRes.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
