from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
import re

doc = Document()

style = doc.styles['Normal']
font = style.font
font.name = 'Calibri'
font.size = Pt(11)

for level in range(1, 4):
    h = doc.styles[f'Heading {level}']
    h.font.color.rgb = RGBColor(0x1a, 0x56, 0xdb)

def add_code_block(text):
    p = doc.add_paragraph()
    p.style = doc.styles['Normal']
    run = p.add_run(text)
    run.font.name = 'Consolas'
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(0x33, 0x33, 0x33)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(6)

def add_table(headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Table Grid'
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = h
        for p in cell.paragraphs:
            for r in p.runs:
                r.bold = True
                r.font.size = Pt(10)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = str(val)
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.size = Pt(10)

doc.add_heading('ASEAN Marketplace — System Documentation', 0)

doc.add_heading('1. Authentication System', 1)
doc.add_paragraph('Tech Stack: bcryptjs (12 rounds), jose (JWT HS256), Drizzle ORM, Cookie-based auth (auth_token httpOnly + token client-readable)')

doc.add_paragraph('Auth Flow:')
add_code_block('Register -> POST /api/auth/register -> bcrypt hash -> Drizzle INSERT')
add_code_block('Login    -> POST /api/auth/login    -> verify password -> sign JWT -> Set cookies')
add_code_block('Protected Route <- proxy.ts <- verify JWT <- set x-user-id/x-user-role headers')

doc.add_heading('JWT Payload', 2)
add_table(['Field', 'Type', 'Description'], [
    ['userId', 'string', 'UUID from users table'],
    ['email', 'string', 'User email'],
    ['role', 'string', 'SUPER_ADMIN, ADMIN, VENDOR, CUSTOMER, DRIVER, SUPPORT'],
    ['country', 'string', 'ISO country code'],
    ['tenantId', 'string', 'UUID of tenant (nullable)'],
    ['name', 'string', 'Display name'],
])

doc.add_heading('Auth Tables (5 Drizzle-managed)', 2)
add_table(['Table', 'Purpose'], [
    ['users', 'User accounts with embedded auth (email, password, role, tenantId)'],
    ['tenants', 'Multi-tenant organizations'],
    ['sessions', 'Active user sessions'],
    ['password_resets', 'Password reset tokens'],
    ['audit_logs', 'Security audit trail'],
])

doc.add_paragraph('Seed command: npm run db:seed')
add_code_block('Creates: admin@company.com / AdminSecurePass123! (SUPER_ADMIN)')

doc.add_heading('2. Proxy Middleware', 1)
doc.add_paragraph('Route protection matrix:')
add_table(['Route Type', 'Behavior'], [
    ['/_next/*, /favicon, /api/health', 'Always pass through'],
    ['PUBLIC_API_ROUTES', 'Pass through (optionally sets user headers if valid JWT)'],
    ['Other /api/*', 'Require valid JWT, return 401 if missing/invalid'],
    ['/dashboard, /orders', 'Redirect to /login if no valid JWT'],
    ['/login', 'Redirect to /dashboard if already authenticated'],
])

doc.add_paragraph('Public API Routes: /api/auth/login, /api/auth/register, /api/auth/reset, /api/auth/forgot-password, /api/health, /api/products, /api/promptpay/generate, /api/delivery, /api/ai/chat')

doc.add_heading('User Headers (set by proxy after JWT verification)', 2)
add_table(['Header', 'Source'], [
    ['x-user-id', 'JWT payload'],
    ['x-user-role', 'JWT payload'],
    ['x-user-country', 'JWT payload'],
    ['x-user-tenant-id', 'JWT payload'],
    ['x-user-name', 'JWT payload'],
])

doc.add_heading('3. MicroCyclops AI Agent', 1)
doc.add_paragraph('Model: llama-3.3-70b-versatile (Groq). Flow: Two-step: tool call detection -> execution -> streaming response. 13 tool definitions for function calling.')

doc.add_heading('Tool Inventory', 2)
add_table(['Tool', 'Description', 'Requires Auth'], [
    ['get_products', 'List products, filter by category/vendor', 'No (vendor filter for VENDOR)'],
    ['search_products', 'Search products by keyword', 'No'],
    ['get_vendors', 'List all vendors', 'No'],
    ['get_orders', 'List orders, filter by status/vendor', 'No (vendor filter for VENDOR)'],
    ['update_order_status', 'Update order status', 'No'],
    ['get_security_alerts', 'View security alerts', 'No'],
    ['get_security_metrics', 'View security metrics', 'No'],
    ['get_floral_products', 'Browse HANA floral catalog', 'No'],
    ['get_deals', 'Find deals via Selena', 'No'],
    ['get_engines', 'List AI engines', 'No'],
    ['get_current_user', 'Get authenticated user profile', 'Yes'],
    ['create_product', 'Create new product', 'Yes (VENDOR/SUPER_ADMIN)'],
    ['get_delivery_options', 'Calculate shipping costs/ETAs', 'No'],
])

doc.add_paragraph('Auth-aware behavior: Reads x-user-* headers from proxy, injects user context into system prompt, resolves vendorId for VENDOR users, auto-filters products/orders by vendor scope.')

doc.add_heading('4. Backend API (Hono.js + Drizzle)', 1)
doc.add_paragraph('Docker container on port 8787. PostgreSQL via postgres.js + Drizzle ORM. Version 2.1.0.')

doc.add_heading('Key API Endpoints', 2)
add_table(['Endpoint', 'Methods', 'Description'], [
    ['/', 'GET', 'Service info'],
    ['/health', 'GET', 'Health check with DB status'],
    ['/api/products', 'GET, POST', 'List/search/create products'],
    ['/api/products/:id', 'GET', 'Get single product'],
    ['/api/products/vendors', 'GET', 'List vendors (optional ?owner_id=)'],
    ['/api/orders', 'GET', 'List orders (?status=, ?vendor_id=)'],
    ['/api/orders/:id/status', 'PATCH', 'Update order status'],
    ['/api/delivery/rates', 'POST', 'Calculate shipping rates'],
    ['/api/delivery/shipments', 'GET, POST', 'List/create shipments'],
    ['/api/delivery/track/:tn', 'GET', 'Track shipment'],
    ['/api/wise/rates', 'GET', 'FX rates'],
    ['/api/promptpay/*', 'GET, POST', 'PromptPay QR payments'],
])

doc.add_heading('Business Tables (8 Drizzle-mapped)', 2)
add_table(['Table', 'Description'], [
    ['products', 'Marketplace products with vendor, price, stock, blockchain cert'],
    ['orders', 'Customer orders with items, status, vendor'],
    ['payments', 'Payment records'],
    ['vendors', 'Seller profiles with ownerId linking to users'],
    ['carriers', 'Shipping carriers and service regions'],
    ['shipments', 'Delivery shipments with tracking'],
    ['jobs', 'Background job tracking'],
    ['subscribers', 'Newsletter email subscribers'],
])

doc.add_heading('5. External Services', 1)
doc.add_paragraph('HANA: https://hana-ai-api.aekbuffalo.workers.dev - Thai florist catalog')
doc.add_paragraph('Selena: https://selena-gateway.sv9.workers.dev - Deals from Shopify/Shopee')
doc.add_paragraph('Groq: https://api.groq.com/openai/v1/chat/completions - llama-3.3-70b-versatile for AI')

doc.add_heading('6. Quick Start', 1)
add_code_block('npm install')
add_code_block('docker compose up -d postgres')
add_code_block('npx drizzle-kit push')
add_code_block('npm run db:seed')
add_code_block('docker compose up -d asean-api')
add_code_block('npm run dev   # -> http://localhost:3000')

doc.add_heading('7. CI/CD Pipeline', 1)
add_table(['Job', 'Description', 'Trigger'], [
    ['lint', 'ESLint + TypeScript check', 'Every push'],
    ['test', 'Vitest unit tests', 'Every push'],
    ['build', 'Next.js production build', 'Every push'],
    ['db-migrate', 'drizzle-kit generate + migrate', 'Main branch'],
    ['docker', 'Build & push Docker image to GHCR', 'Main branch'],
    ['deploy-worker', 'Deploy Cloudflare Worker', 'Main branch'],
])

doc.add_heading('8. Database Schema (18 Tables)', 1)
doc.add_paragraph('Auth (5 Drizzle): tenants, users, sessions, password_resets, audit_logs')
doc.add_paragraph('Business (13): products, orders, payments, vendors, carriers, shipments, jobs, subscribers, and 5 more from init.sql')

doc.save('/home/stevejohn/asean-marketplace/full-marketplace/docs/system-complete.docx')
print('DOCX created successfully')
