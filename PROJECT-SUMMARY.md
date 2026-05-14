# 🏗️ AGX9 — Agentic Engine Project Structure & Status

> **Last Updated:** 2026-05-14
> **Session Summary:** Full code review, 13 security/performance/correctness fixes, Shopify import, MCP tools built

---

## 📁 Project Directory Structure

### Root Files
| File | Purpose | Status |
|------|---------|--------|
| `tsconfig.json` | TypeScript config | ✅ |
| `package.json` | Main project deps: Next.js 16.2.6, Turbopack, Tailwind 4 | ✅ |
| `next.config.js` | Next.js config | ✅ |
| `proxy.ts` | Edge middleware — JWT auth, security headers, route protection | ✅ **Fixed** |
| `drizzle.config.ts` | Drizzle ORM config | ✅ |
| `AGENTS.md` | Agent instructions | ✅ |
| `OPTIMIZATION-ROADMAP.md` | Performance budget & action items | ✅ |
| `README.md` | Project overview | ✅ |

### `app/` — Next.js App Router (Frontend + API Routes)

#### API Routes
| File | Purpose | Status |
|------|---------|--------|
| `app/api/orders/route.ts` | GET + PATCH orders | ✅ **Auth added** |
| `app/api/orders/[id]/status/route.ts` | PATCH order status | ✅ **Auth added, error fixed** |
| `app/api/products/route.ts` | GET + POST products (proxy) | ✅ **jose JWT verified, tenant header** |
| `app/api/products/[id]/route.ts` | Single product endpoint | ✅ |
| `app/api/auth/*/route.ts` | Login, register, logout, reset, forgot, me | ✅ |
| `app/api/promptpay/generate/route.ts` | QR code generation | ✅ |
| `app/api/promptpay/verify/route.ts` | QR payload verification | ✅ **New** |
| `app/api/delivery/[[...route]]/route.ts` | Carrier/rate/shipment API | ✅ |
| `app/api/delivery/routes.ts` | Delivery route definitions | ✅ |
| `app/api/ai/chat/route.ts` | AI chat endpoint | ✅ |
| `app/api/engines/[id]/route.ts` | Engine CRUD | ✅ |
| `app/api/engines/[id]/deploy/route.ts` | Engine deploy | ✅ |
| `app/api/security/alerts/route.ts` | Security alerts | ✅ |
| `app/api/security/metrics/route.ts` | Security metrics | ✅ |
| `app/api/sitemap/route.ts` | Sitemap generator | ✅ |
| `app/api/robots/route.ts` | Robots.txt | ✅ |
| `app/api/ws/route.ts` | WebSocket endpoint | ✅ |

#### Pages (Client-Side)
| File | Purpose | Status |
|------|---------|--------|
| `app/page.tsx` | Landing page — product listing | ✅ **Shared fetcher, Suspense** |
| `app/checkout/page.tsx` | Multi-step checkout form | ✅ **Currency fixed, Suspense** |
| `app/payment/page.tsx` | QR payment (PromptPay) | ✅ **DOMParser sanitization** |
| `app/order/[id]/page.tsx` | Order detail view | ✅ **tenantId param** |
| `app/orders/page.tsx` | Orders list | ✅ **tenantId param** |
| `app/login/page.tsx` | Login page | ✅ |
| `app/register/page.tsx` | Registration page | ✅ |
| `app/forgot-password/page.tsx` | Password reset request | ✅ |
| `app/dashboard/page.tsx` | Seller dashboard home | ✅ |
| `app/dashboard/*/page.tsx` | Dashboard sub-pages | ✅ |
| `app/layout.tsx` | Root layout | ✅ |

#### Client Libraries
| File | Purpose | Status |
|------|---------|--------|
| `app/lib/orders.ts` | Order CRUD (localStorage, tenant-scoped) | ✅ **Race condition fixed** |
| `app/lib/delivery.ts` | Delivery API client (carriers, rates, tracking) | ✅ |
| `app/lib/payments.ts` | Payment methods config | ✅ |
| `app/lib/auth.ts` | `getTenantId()` — client-side JWT tenant extraction | ✅ **New** |
| `app/lib/config.ts` | App configuration | ✅ |
| `lib/fetcher.ts` | Shared typed fetcher (throws on non-2xx) | ✅ |
| `lib/auth.ts` | Server-side auth utilities | ✅ |
| `lib/engines/store.ts` | Engine state management | ✅ |
| `lib/engines/types.ts` | Engine type definitions | ✅ |
| `hooks/use-auth.ts` | Auth hook | ✅ |
| `hooks/use-websocket.ts` | WebSocket hook | ✅ |
| `contexts/theme-context.tsx` | Theme provider | ✅ |
| `contexts/language-context.tsx` | i18n context | ✅ |
| `components/` | UI components (Radix + custom) | ✅ |

### `worker/` — Cloudflare Workers (Backend)

| File | Purpose | Status |
|------|---------|--------|
| `worker/src/index.ts` | Worker entry point | ✅ |
| `worker/src/asi.ts` | **5-agent pipeline** (Planner→Sensor→Reasoner→Action→Evaluator) | ✅ **Timeouts + error handling** |
| `worker/src/agent-mcp-tools.ts` | **MCP tools wrapping agent pipeline** | ✅ **New — 9 tools** |
| `worker/src/mcp-server.ts` | **MCP server integration** (Direct or HTTP Bridge) | ✅ **New** |
| `worker/src/a2a.ts` | Agent-to-Agent protocol | ✅ |
| `worker/src/orders.ts` | Order processing | ✅ |
| `worker/src/payments.ts` | Payment processing | ✅ |
| `worker/src/promptpay.ts` | PromptPay integration | ✅ |
| `worker/src/vision.ts` | Vision/AI image processing | ✅ |
| `worker/src/geo.ts` | GeoIP / country detection | ✅ |
| `worker/src/subscribe.ts` | Subscription handling | ✅ |
| `worker/src/social/` | Social media integrations (FB, Twitter, LinkedIn) | ✅ |
| `worker/src/wise.ts` | Wise (money transfer) integration | ✅ |
| `worker/src/blockchain.ts` | Blockchain utilities | ✅ |
| `worker/src/ucp.ts` | User consent platform | ✅ |
| `worker/src/agrihub.ts` | AgriHub integration | ✅ |
| `worker/src/agents/registry.ts` | Agent registry | ✅ |
| `api/` | REST API server (Drizzle + D1) | ✅ |

### PromptPay Gateway (Separate Microservice)
| Path | Purpose |
|------|---------|
| `promptpay-gateway/` | Standalone PromptPay QR payment gateway |
| `promptpay-gateway/src/index.ts` | Gateway entry |
| `promptpay-gateway/src/pages/*` | Bill, topup, invoice, export pages |
| `promptpay-gateway/src/qrcode-lib.ts` | QR code generation |

---

## ✅ All 13 Fixes Applied (Verified: `tsc --noEmit` — 0 errors)

| # | Category | Fix | File(s) |
|---|----------|-----|---------|
| 1 | 🔐 Security | Auth on `GET /api/orders` | `app/api/orders/route.ts` |
| 2 | 🔐 Security | Auth on `PATCH /api/orders` | `app/api/orders/route.ts` |
| 3 | 🔐 Security | Auth on `PATCH /api/orders/[id]/status` | `app/api/orders/[id]/status/route.ts` |
| 4 | 🔐 Security | JWT fail-fast per-request guard | `proxy.ts` |
| 5 | 🔐 Security | Signature-verified JWT decode (`jose`) | `app/api/products/route.ts` |
| 6 | 🔧 Correctness | Atomic order ID counter (race fix) | `app/lib/orders.ts` |
| 7 | 🌏 Correctness | Correct currency symbols (฿ Rp RM S$ ₫ ₱) | `app/checkout/page.tsx` |
| 8 | ⚡ Reliability | Per-agent 8s timeouts + error isolation | `worker/src/asi.ts` |
| 9 | 🔒 Multi-Tenant | Tenant-scoped orders API | `app/api/orders/route.ts` + `[id]/status/route.ts` |
| 10 | 🔒 Multi-Tenant | localStorage namespaced by tenant | `app/lib/orders.ts` |
| 11 | 🔒 Multi-Tenant | Products API forwards `x-tenant-id` | `app/api/products/route.ts` |
| 12 | 🛡️ Security | DOMParser SVG sanitization | `app/payment/page.tsx` |
| 13 | 🎨 UX | Suspense boundaries + shared fetcher | `app/page.tsx`, `app/checkout/page.tsx` |

### New Files Created
| File | Purpose |
|------|---------|
| `app/lib/auth.ts` | Client-side `getTenantId()` — extracts tenant from cookie |
| `worker/src/agent-mcp-tools.ts` | 9 MCP tools wrapping the agent pipeline |
| `worker/src/mcp-server.ts` | MCP server with Direct + HTTP Bridge modes |
| `scripts/import-shopify-products.mjs` | Shopify Storefront → Marketplace importer |
| `scripts/push-products-to-api.mjs` | Pushes imported products to API |
| `shopify-thaimarket-goods-products.json` | 5 products from Alinda Decor |
| `scripts/test-mcp.mjs` | Integration test script |
| `DOCUMENTATION.md` | Full markdown documentation |
| `DIAGRAMS.md` | Mermaid architecture diagrams |

---

## 🧪 Latest Live Test Results

```
🧪 Test 1: Worker Health          → ✅ ok
🧪 Test 2: Full Agent Pipeline    → ✅ score=0.8, 6.5s latency
🧪 Test 3: Agent Memory Store     → ⚠️ Needs Vectorize+KV (prod only)
🧪 Test 4: Agent Memory Search    → ⚠️ Needs Vectorize (prod only)
🧪 Test 5: Agent Status           → ✅ All 5 agents online
🧪 Test 6: ASEAN Countries        → ✅ 10 countries
🧪 Test 7: Timeout Protection     → ✅ 7.3s, no hangs
```

---

## 🔧 Deploy Checklist

```bash
# 1. Generate JWT secret (one-time)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# 2. Set production secrets
wrangler secret put JWT_SECRET        # Cloudflare Worker
# Add JWT_SECRET to .env.local        # Next.js dev

# 3. Set NEXT_PUBLIC_API_URL
# Point to your deployed Worker URL:
# https://asean-promptpay.system-a59.workers.dev

# 4. Deploy Worker
cd asean-marketplace/full-marketplace
wrangler deploy

# 5. Deploy Next.js
npm run build
npm run start
# or deploy to Vercel

# 6. Import products (if needed)
node scripts/import-shopify-products.mjs
node scripts/push-products-to-api.mjs

# 7. Verify
curl -v http://yoursite.com/api/orders        # → 401 JSON
curl -H "Authorization: Bearer <TOKEN>" ...   # → 200 JSON
```

---

## 🚧 Pending Items

| Item | Blocker | Priority |
|------|---------|----------|
| Vectorize + KV bindings | Cloudflare dashboard config | **P1** — needed for agent memory |
| D1 database setup | `wrangler d1 create` + migrations | **P1** — if using DB instead of localStorage |
| Production `JWT_SECRET` | Generate & set via `wrangler secret put` | **P0** — blocking deploy |
| `NEXT_PUBLIC_API_URL` | Set to deployed Worker URL | **P0** — blocking deploy |
| Agent memory in MCP tools | Needs Vectorize+KV in production | **P2** |
| Shopify inventory sync | Products are out of stock on source | **P3** |
| Next.js 16 upgrade | ERP dashboard client decision | **P3** — separate project |

---

## 📱 Continue Later

**To pick up where we left off:**

1. Open this file: `DOCUMENTATION.md` or `DIAGRAMS.md`
2. Check pending items above
3. Run `npx tsc --noEmit` to verify everything still compiles
4. Start dev: `wrangler dev` + `npm run dev`
5. Re-run tests: `node scripts/test-mcp.mjs`
