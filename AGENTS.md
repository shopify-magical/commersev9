<!-- BEGIN:creds -->
# Cloudflare Credentials (PromptPay Gateway)
- **Token:** Set via `CF_API_TOKEN` or `CLOUDFLARE_API_TOKEN` env var
- **Account ID:** Set via `CF_ACCOUNT_ID` or `CLOUDFLARE_ACCOUNT_ID` env var
- **Live URL:** `https://asean-promptpay.system-a59.workers.dev`
<!-- END:creds -->

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:optimization-brief -->
# Performance Renaissance — System Brief

**Role:** Senior Software Architect  
**Objective:** Produce an actionable optimization roadmap. Output as structured markdown with sections: Bottlenecks, Performance Budgets, Action Items, Expected Impact.

**Stack:**
- Next.js 16 + Turbopack + Tailwind CSS 4
- Cloudflare Workers (Hono.js) — AI, D1, Vectorize, KV
- Runtime deps: ~40 packages (Radix UI, framer-motion, lucide-react)

**Worker Gateway:** `https://asean-marketplace-gateway.system-a59.workers.dev`  
**Frontend:** ASEAN Marketplace (cross-border e-commerce, 10 SEA countries)

**Target KPIs:**
- LCP < 2s, CLS < 0.05, INP < 100ms
- Lighthouse > 95
- Bundle < 120KB gzipped
- Worker cold start < 50ms, p95 latency < 200ms

**Analyze across 4 pillars:**

1. **Refactor** — dead code, dependency bloat, tree-shaking gaps, duplicate logic between `app/lib/` and `lib/`
2. **Resync** — client/server data alignment, localStorage vs API fallback patterns, API proxy overhead in `proxy.ts`
3. **Revalidate** — cache strategy, SWR, ISR, edge caching, stale-while-revalidate for product/order data
4. **Resonance** — loading states, optimistic UI, skeleton screens, transition smoothness, AI response streaming

**Key files to audit:**
- `app/page.tsx` — landing page with blockchain products fetch
- `app/checkout/page.tsx` — multi-step form
- `app/payment/page.tsx` — QR payment flow
- `app/dashboard/` — AI command center, agent chat, engine management
- `worker/src/asi.ts` — 5-agent swarm pipeline
- `proxy.ts` — middleware auth routing

**Deliver:** Prioritized list of 5-10 concrete changes with estimated effort (hours) and expected KPI lift.
<!-- END:optimization-brief -->
