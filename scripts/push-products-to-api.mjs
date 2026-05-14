/**
 * Push imported Shopify products to the Marketplace API
 *
 * Usage: node scripts/push-products-to-api.mjs
 *
 * Requires:
 *   - JWT_SECRET env var (for generating auth tokens)
 *   - NEXT_PUBLIC_API_URL env var (or defaults to http://localhost:5050)
 */

import { readFileSync } from 'fs';
import { SignJWT } from 'jose';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('❌ JWT_SECRET environment variable is required');
  console.error('   export JWT_SECRET="your-secret-here"');
  process.exit(1);
}

// Generate an admin token for product creation
async function generateToken() {
  return await new SignJWT({
    userId: 'import-script',
    role: 'SUPER_ADMIN',
    tenantId: 'alinda-decor',
    name: 'Shopify Importer',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .sign(new TextEncoder().encode(JWT_SECRET));
}

async function pushProduct(product, token) {
  const body = {
    name: product.name,
    description: product.description,
    price: product.price,
    currency: product.currency,
    category: product.category || 'Other',
    subCategory: product.subCategory || '',
    vendor: product.vendorName || 'Alinda Decor',
    vendorId: product.vendorId || 'alinda-decor',
    stock: product.stock || 0,
    tags: product.tags || [],
    source: product.source || 'shopify',
    shopifyUrl: product.url || '',
    images: product.images || [],
    attributes: product.attributes || {},
    certified: product.certified || false,
    sku: product.sku || null,
    weight: product.weight || null,
    weightUnit: product.weightUnit || null,
  };

  const res = await fetch(`${API_BASE}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'x-tenant-id': 'alinda-decor',
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function main() {
  // Load imported products
  let products;
  try {
    const raw = readFileSync('shopify-thaimarket-goods-products.json', 'utf-8');
    products = JSON.parse(raw).products;
  } catch (err) {
    console.error(`❌ Failed to read products file: ${err.message}`);
    console.error('   Run import first: node scripts/import-shopify-products.mjs');
    process.exit(1);
  }

  console.log(`\n🚀 Pushing ${products.length} products to ${API_BASE}\n`);

  // Generate auth token
  const token = await generateToken();
  console.log(`🔑 Generated SUPER_ADMIN token for import\n`);

  let success = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    process.stdout.write(`  [${i + 1}/${products.length}] ${product.name}... `);

    try {
      const result = await pushProduct(product, token);

      if (result.status >= 200 && result.status < 300) {
        console.log(`✅ (${result.status})`);
        success++;
      } else {
        console.log(`❌ (${result.status}) ${result.data?.error || 'Unknown error'}`);
        failed++;
        errors.push({ name: product.name, status: result.status, error: result.data });
      }
    } catch (err) {
      console.log(`💥 ${err.message}`);
      failed++;
      errors.push({ name: product.name, error: err.message });
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log(`📊 Import Complete:`);
  console.log(`   ✅ Success: ${success}`);
  console.log(`   ❌ Failed:  ${failed}`);
  console.log(`   Total:     ${products.length}`);

  if (errors.length > 0) {
    console.log('\n⚠️  Errors:');
    errors.forEach((e) => {
      console.log(`   - ${e.name}: ${JSON.stringify(e.error || e.error).slice(0, 100)}`);
    });
  }

  console.log('');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});