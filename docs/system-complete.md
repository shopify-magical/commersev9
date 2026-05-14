# ASEAN Marketplace — System Documentation

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   Next.js 16 (Frontend)              │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────┐  │
│  │  Pages   │  │ API Routes│  │  proxy.ts (Auth) │  │
│  └──────────┘  └──────────┘  └───────────────────┘  │
│       │              │                │              │
│  ┌─────────────────────────────────────────────────┐ │
│  │         MicroCyclops (AI Chat Agent)             │ │
│  │   - 12 Tool Definitions (Groq Function Call)    │ │
│  │   - Auth-Aware Context Injection                  │ │
│  └─────────────────────────────────────────────────┘ │
├──────────────────────┬──────────────────────────────┤
│      PostgreSQL      │    Docker (Hono API)          │
│  ┌────────────────┐  │  ┌─────────────────────────┐  │
│  │ Auth Tables    │  │  │ Drizzle ORM Queries      │  │
│  │ (Drizzle)       │  │  │ - Products, Orders       │  │
│  │ - users         │  │  │ - Payments, PromptPay   │  │
│  │ - tenants       │  │  │ - Delivery, Carriers    │  │
│  │ - sessions      │  │  │ - Vendors, Subscribers  │  │
│  │ - password_resets│  │  └─────────────────────────┘  │
│  │ - audit_logs    │  │         Port 8787             │
│  └────────────────┘  └──────────────────────────────┘
└─────────────────────────────────────────────────────┘
```

---

## 1. Authentication System

### Tech Stack
- **bcryptjs** — password hashing (12 salt rounds)
- **jose** — JWT signing/verification (HS256)
- **Drizzle ORM** — user/tenant persistence
- **Cookie-based** — `auth_token` (httpOnly) + `token` (client-readable)

### Auth Flow
```
Register ──► POST /api/auth/register ──► bcrypt hash ──► Drizzle INSERT
                │
Login     ──► POST /api/auth/login    ──► verify password ──► sign JWT
                │                                              │
                └──── Set cookies: auth_token + token + auth_status
                                    │
Protected   ◄── proxy.ts ──► verify JWT ──► set x-user-id / x-user-role
Route                                    headers on request
```

### JWT Payload
| Field | Type | Description |
|-------|------|-------------|
| `userId` | string | UUID from users table |
| `email` | string | User email |
| `role` | string | SUPER_ADMIN, ADMIN, VENDOR, CUSTOMER, DRIVER, SUPPORT |
| `country` | string | ISO country code |
| `tenantId` | string | UUID of tenant (nullable) |
| `name` | string | Display name |

### Auth Tables (5 Drizzle-managed)
| Table | Purpose |
|-------|---------|
| `users` | User accounts with embedded auth (email, password, role, tenantId) |
| `tenants` | Multi-tenant organizations |
| `sessions` | Active user sessions |
| `password_resets` | Password reset tokens |
| `audit_logs` | Security audit trail |

### Seed Script
```bash
npm run db:seed
```
Creates default tenant + SUPER_ADMIN user:
- Email: `admin@company.com`
- Password: `AdminSecurePass123!`

---

## 2. Proxy Middleware (`proxy.ts`)

### Route Protection
| Route Type | Behavior |
|------------|----------|
| `/_next/*`, `/favicon`, `/api/health` | Always pass through |
| `PUBLIC_API_ROUTES` | Pass through (optionally sets user headers if valid JWT exists) |
| Other `/api/*` | Require valid JWT, return 401 if missing/invalid |
| `/dashboard`, `/orders` | Redirect to `/login` if no valid JWT |
| `/login` | Redirect to `/dashboard` if already authenticated |

### PUBLIC_API_ROUTES
- `/api/auth/login`, `/api/auth/register`, `/api/auth/reset`, `/api/auth/forgot-password`
- `/api/health`, `/api/products`, `/api/promptpay/generate`, `/api/delivery`
- `/api/ai/chat`

### User Headers (set by proxy after JWT verification)
| Header | Source |
|--------|--------|
| `x-user-id` | JWT payload |
| `x-user-role` | JWT payload |
| `x-user-country` | JWT payload |
| `x-user-tenant-id` | JWT payload |
| `x-user-name` | JWT payload |

---

## 3. MicroCyclops AI Agent

### Architecture
- **Model:** `llama-3.3-70b-versatile` (Groq)
- **Flow:** Two-step: tool call detection → execution → streaming response
- **12 tool definitions** for function calling

### Tool Inventory
| Tool | Description | Requires Auth |
|------|-------------|---------------|
| `get_products` | List products, filter by category/vendor | No (vendor filter for VENDOR users) |
| `search_products` | Search products by keyword | No |
| `get_vendors` | List all vendors | No |
| `get_orders` | List orders, filter by status/vendor | No (vendor filter for VENDOR users) |
| `update_order_status` | Update order status | No |
| `get_security_alerts` | View security alerts | No |
| `get_security_metrics` | View security metrics | No |
| `get_floral_products` | Browse HANA floral catalog | No |
| `get_deals` | Find deals via Selena | No |
| `get_engines` | List AI engines | No |
| `get_current_user` | Get authenticated user profile | Yes |
| `create_product` | Create new product | Yes (VENDOR/SUPER_ADMIN) |
| `get_delivery_options` | Calculate shipping costs/ETAs | No |

### Auth-Aware Behavior
- Reads `x-user-*` headers from proxy
- Injects user context into system prompt
- For VENDOR users: resolves `vendorId` via `GET /api/products/vendors?owner_id=USER_ID`
- VENDOR role auto-filters products/orders by vendor scope
- `create_product` enforces VENDOR/SUPER_ADMIN role check

---

## 4. Backend API (Hono.js + Drizzle)

### Docker Container
- **Image:** `full-marketplace-api`
- **Port:** 8787
- **Runtime:** `@hono/node-server`
- **Database:** PostgreSQL via `postgres.js` + Drizzle ORM

### API Endpoints
| Endpoint | Methods | Description |
|----------|---------|-------------|
| `/` | GET | Service info (version 2.1.0) |
| `/health` | GET | Health check with DB status |
| `/api/products` | GET, POST | List/search/create products |
| `/api/products/:id` | GET | Get single product |
| `/api/products/vendors` | GET | List vendors (optional `?owner_id=`) |
| `/api/products/verify` | POST | Blockchain product verification |
| `/api/orders` | GET | List orders (filter by `?status=`, `?vendor_id=`) |
| `/api/orders/:id` | GET | Get single order |
| `/api/orders/:id/status` | PATCH | Update order status |
| `/api/payments` | POST, GET | Create/list payments |
| `/api/payments/:id` | GET | Get payment |
| `/api/promptpay/generate` | POST | Generate PromptPay QR |
| `/api/promptpay/qr-image` | GET | Get QR image |
| `/api/promptpay/verify` | POST | Verify payment |
| `/api/delivery/carriers` | GET | List carriers |
| `/api/delivery/rates` | POST | Calculate shipping rates |
| `/api/delivery/shipments` | GET, POST | List/create shipments |
| `/api/delivery/shipments/:id` | GET, PATCH | Get/update shipment |
| `/api/delivery/track/:tn` | GET | Track shipment |
| `/api/delivery/webhook/:carrier` | POST | Carrier webhook |
| `/api/wise/rates` | GET | FX rates |
| `/api/wise/exchange` | POST | Currency exchange |
| `/api/subscribe` | GET, POST, DELETE | Newsletter subscriptions |
| `/asi/*` | GET | AI engine status/health |

### Business Tables (8 Drizzle-mapped)
| Table | Description |
|-------|-------------|
| `products` | Marketplace products with vendor, price, stock, blockchain cert |
| `orders` | Customer orders with items, status, vendor |
| `payments` | Payment records |
| `vendors` | Seller/vendor profiles with ownerId linking to users |
| `carriers` | Shipping carriers and their service regions |
| `shipments` | Delivery shipments with tracking |
| `jobs` | Background job tracking |
| `subscribers` | Newsletter email subscribers |

---

## 5. External Services

### HANA (Floral Catalog)
- **URL:** `https://hana-ai-api.aekbuffalo.workers.dev`
- **Endpoint:** `GET /api/products?type=floral|product`
- **Purpose:** Thai florist catalog with bilingual support

### Selena (Deals Engine)
- **URL:** `https://selena-gateway.sv9.workers.dev`
- **Endpoint:** `POST /agent/execute`
- **Purpose:** Find deals from Shopify/Shopee

### Groq (AI Engine)
- **Model:** `llama-3.3-70b-versatile`
- **API:** `https://api.groq.com/openai/v1/chat/completions`
- **Purpose:** MicroCyclops AI brain for function calling + streaming

---

## 6. Configuration

### Environment Variables (`.env.local`)
| Variable | Description | Default |
|----------|-------------|---------|
| `GROQ_API_KEY` | Groq API key | — |
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:8787` |
| `NEXT_PUBLIC_MERCHANT_PPID` | PromptPay merchant ID | `0840871065` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://asean:asean_secret@localhost:5432/asean_marketplace` |
| `JWT_SECRET` | JWT signing secret | Fallback dev-only default |

### Docker Compose
```yaml
services:
  asean-api:
    build: ./api
    ports:
      - "8787:8787"
    environment:
      - DATABASE_URL=postgres://asean:asean_secret@postgres:5432/asean_marketplace
```

---

## 7. CI/CD Pipeline (GitHub Actions)

### Workflow: `deploy.yml`
| Job | Description | Runs On |
|-----|-------------|---------|
| `lint` | ESLint + TypeScript check | Every push |
| `test` | Vitest unit tests | Every push |
| `build` | Next.js production build | Every push |
| `db-migrate` | `drizzle-kit generate` + `drizzle-kit migrate` | Main branch |
| `docker` | Build & push Docker image to GHCR | Main branch |
| `deploy-worker` | Deploy Cloudflare Worker via Wrangler | Main branch |

---

## 8. Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (Docker)
docker compose up -d postgres

# 3. Run migrations
npx drizzle-kit push

# 4. Seed auth tables
npm run db:seed

# 5. Start backend API (Docker)
docker compose up -d asean-api

# 6. Start frontend
npm run dev
# → http://localhost:3000
```

---

## 9. Database Schema (18 Tables Total)

### Auth Tables (Drizzle-managed, 5)
```
tenants (id, name, slug, domain, created_at, updated_at)
users (id, email, password, name, phone, role, country, tenant_id, created_at, updated_at)
sessions (id, user_id, token, expires_at, created_at)
password_resets (id, user_id, token, expires_at, used, created_at)
audit_logs (id, user_id, action, entity_type, entity_id, details, ip_address, created_at)
```

### Business Tables (init.sql + Drizzle-mapped, 13)
```
products (id, vendor_id, name, description, price, currency, category, ...)
orders (id, payment_id, vendor_id, items, total, currency, status, ...)
payments (id, amount, currency, method, status, promptpay_qr, ...)
vendors (id, name, type, description, owner_id, domain, ...)
carriers (id, name, code, active, countries, supported_services, ...)
shipments (id, order_id, vendor_id, carrier_id, tracking_number, status, ...)
jobs (id, type, status, payload, result, created_at, ...)
subscribers (id, email, country, active, created_at, ...)
```
