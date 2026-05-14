import { Hono } from 'hono'
import { getGeoData, isASEANCountry } from './geo'

const app = new Hono()

const UCP_PROFILE = {
  context: 'https://ucp.dev/2026-01-23/specification/context.json',
  merchant: {
    name: 'ASEAN Marketplace',
    description: 'Cross-border e-commerce platform for Southeast Asia',
    locale: 'en',
    country: 'TH',
    currency: 'THB',
    supportedCurrencies: ['THB', 'USD', 'SGD', 'MYR', 'IDR', 'VND', 'PHP'],
    supportedCountries: ['TH', 'ID', 'MY', 'SG', 'VN', 'PH', 'MM', 'KH', 'LA', 'BN'],
  },
  capabilities: [
    {
      id: 'dev.ucp.shopping.checkout',
      version: '1.0.0',
      description: 'Checkout session management',
      statuses: ['incomplete', 'ready_for_complete', 'completed'],
    },
    {
      id: 'dev.ucp.shopping.fulfillment',
      version: '1.0.0',
      description: 'Shipping and delivery handling',
      methods: ['delivery', 'pickup'],
    },
    {
      id: 'dev.ucp.shopping.payment',
      version: '1.0.0',
      description: 'Payment processing',
      instruments: ['promptpay', 'card', 'bank_transfer'],
    },
    {
      id: 'dev.ucp.shopping.discount',
      version: '1.0.0',
      description: 'Discount and promotional codes',
    },
    {
      id: 'dev.ucp.catalog.product',
      version: '1.0.0',
      description: 'Product listing and search',
    },
    {
      id: 'dev.ucp.agent.asi',
      version: '1.0.0',
      description: 'ASEAN Swarm Intelligence — 5-agent pipeline',
      subAgents: ['planner', 'sensor', 'reasoner', 'action', 'evaluator'],
    },
  ],
  endpoints: {
    productCatalog: '/api/products',
    checkout: '/api/checkout',
    orders: '/api/orders',
    payments: '/api/payments',
    agentOrchestrate: '/asi/orchestrate',
    a2aAgentCard: '/.well-known/agent-card.json',
  },
}

const AGENT_CARD = {
  metadata: {
    name: 'ASEAN Marketplace Bob Agent',
    description: 'Merchant agent for ASEAN cross-border marketplace. Supports UCP commerce + ASI agent pipeline.',
    url: 'https://api.aseanmarketplace.com',
    version: '2.0.0',
  },
  skills: [
    { id: 'dev.ucp.shopping.checkout', name: 'Checkout', description: 'Create and manage checkout sessions' },
    { id: 'dev.ucp.shopping.fulfillment', name: 'Fulfillment', description: 'Shipping and pickup options' },
    { id: 'dev.ucp.shopping.payment', name: 'Payment', description: 'Process payments (PromptPay, card, bank)' },
    { id: 'dev.ucp.catalog.product', name: 'Product Catalog', description: 'Browse and search products' },
    { id: 'dev.ucp.agent.asi', name: 'ASI Pipeline', description: 'Multi-agent AI orchestration' },
  ],
  capabilities: {
    ucp: {
      endpoint: '/.well-known/ucp',
      version: '1.0.0',
    },
    a2a: {
      version: '1.0.0',
      tasks: {
        send: { endpoint: '/a2a/tasks/send', method: 'POST' },
        get: { endpoint: '/a2a/tasks/:id', method: 'GET' },
        cancel: { endpoint: '/a2a/tasks/:id/cancel', method: 'POST' },
      },
      notifications: {
        endpoint: '/a2a/notifications',
        method: 'POST',
      },
    },
  },
  authentication: {
    scheme: 'bearer',
    description: 'API token required for write operations. Public endpoints (catalog, health) are open.',
  },
}

app.get('/.well-known/ucp', c => c.json(UCP_PROFILE))
app.get('/.well-known/agent-card.json', c => c.json(AGENT_CARD))

app.get('/.well-known', c => c.json({
  ucp: '/.well-known/ucp',
  agentCard: '/.well-known/agent-card.json',
  a2a: { spec: 'https://a2a-protocol.org/latest/specification/' },
}))

export { UCP_PROFILE, AGENT_CARD }
export default app
