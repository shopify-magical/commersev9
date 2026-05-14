/**
 * Shopify Collection → ASEAN Marketplace Product Importer
 *
 * Fetches all products from a Shopify collection via Storefront API,
 * transforms them into the marketplace product schema, and saves as JSON.
 *
 * Usage: node scripts/import-shopify-products.mjs
 * Output: shopify-thaimarket-goods-products.json
 *
 * Source tokens:
 *   Storefront (public): <set via SHOPIFY_STOREFRONT_TOKEN env var>
 *   Private (admin):     <set via SHOPIFY_ADMIN_TOKEN env var>
 */

import { writeFileSync } from 'fs';

const SHOPIFY_STORE_URL = process.env.SHOPIFY_STORE_URL || 'alinda-decor.myshopify.com';
const STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN || '';
const COLLECTION_HANDLE = 'thaimarket-goods';
const API_VERSION = '2025-01';

// Category mapping: Shopify → ASEAN Marketplace
const CATEGORY_MAP = {
  'Arts and Crafts': 'Handicrafts',
  'Art and Collectible Art': 'Art & Collectibles',
  "Unisex's Fashion": 'Fashion',
  Tops: 'Clothing',
  Headwear: 'Accessories',
  Bags: 'Bags & Accessories',
  'Crossbody Bag': 'Bags & Accessories',
  Fashion: 'Fashion',
  Decor: 'Home Decor',
  Decoration: 'Home Decor',
  Furniture: 'Furniture',
  Lighting: 'Lighting',
  Lamp: 'Lighting',
  Textile: 'Textiles',
  Fabric: 'Textiles',
  Kitchen: 'Kitchen & Dining',
  Kitchenware: 'Kitchen & Dining',
  Garden: 'Garden & Outdoor',
  Plant: 'Garden & Outdoor',
};

const COLLECTION_QUERY = `
  query($handle: String!) {
    collectionByHandle(handle: $handle) {
      title
      description
      seo {
        title
        description
      }
      products(first: 250) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          cursor
          node {
            id
            title
            description
            handle
            vendor
            productType
            tags
            availableForSale
            totalInventory
            images(first: 10) {
              edges {
                node {
                  src
                  altText
                  width
                  height
                }
              }
            }
            variants(first: 100) {
              edges {
                node {
                  id
                  title
                  sku
                  price {
                    amount
                    currencyCode
                  }
                  compareAtPrice {
                    amount
                    currencyCode
                  }
                  availableForSale
                  quantityAvailable
                  weight
                  weightUnit
                  selectedOptions {
                    name
                    value
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

async function fetchShopify(query, variables = {}) {
  const res = await fetch(
    `https://${SHOPIFY_STORE_URL}/api/${API_VERSION}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    }
  );

  if (!res.ok) {
    throw new Error(`Shopify API error: ${res.status} ${res.statusText}`);
  }

  const { data, errors } = await res.json();
  if (errors?.length) {
    console.error('GraphQL errors:', JSON.stringify(errors, null, 2));
    throw new Error('GraphQL query failed');
  }
  return data;
}

function mapCategory(shopifyCategory) {
  if (!shopifyCategory) return 'Other';
  const parts = shopifyCategory.split('>').map((p) => p.trim());
  // Try full match first
  for (const part of parts) {
    if (CATEGORY_MAP[part]) return CATEGORY_MAP[part];
  }
  // Fallback to last part
  const last = parts[parts.length - 1];
  return CATEGORY_MAP[last] || last || 'Other';
}

function transformProduct(node) {
  const variants = node.variants?.edges?.map((e) => e.node) || [];
  const images = node.images?.edges?.map((e) => e.node) || [];

  const firstVariant = variants[0];
  const price = parseFloat(firstVariant?.price?.amount || 0);
  const currency = (firstVariant?.price?.currencyCode || 'THB').toUpperCase();
  const compareAtPrice = firstVariant?.compareAtPrice
    ? parseFloat(firstVariant.compareAtPrice.amount)
    : null;

  // Build attribute map from variant options
  const attributes = {};
  variants.forEach((v) => {
    v.selectedOptions?.forEach((opt) => {
      const key = opt.name.toLowerCase().replace(/\s+/g, '_');
      if (!attributes[key]) attributes[key] = [];
      if (!attributes[key].includes(opt.value)) {
        attributes[key].push(opt.value);
      }
    });
  });
  for (const key of Object.keys(attributes)) {
    if (attributes[key].length === 1) {
      attributes[key] = attributes[key][0];
    }
  }

  // Map category
  const rawCategory = node.productType || '';
  const category = mapCategory(rawCategory);

  // Tags for certified/blocked
  const tagLower = (node.tags || []).map((t) => t.toLowerCase());

  return {
    id: `SHOP-${node.id.split('/').pop()}`,
    vendorId: node.vendor || 'alinda-decor',
    vendorName: node.vendor || 'Alinda Decor',
    name: node.title,
    description: (node.description || '').slice(0, 500).replace(/<[^>]*>/g, ''),
    price: price,
    currency: currency,
    category: category,
    subCategory: attributes['title'] || node.productType || '',
    stock: variants.reduce((sum, v) => sum + (v.quantityAvailable || 0), 0),
    ...(compareAtPrice &&
      compareAtPrice > price && { originalPrice: compareAtPrice }),
    certified:
      tagLower.includes('certified') ||
      tagLower.includes('verified') ||
      tagLower.includes('organic'),
    ...(Object.keys(attributes).length > 0 && { attributes }),
    images: images.map((img) => ({
      url: img.src,
      alt: img.altText || node.title,
      width: img.width,
      height: img.height,
    })),
    weight: variants[0]?.weight || null,
    weightUnit: variants[0]?.weightUnit?.toLowerCase() || null,
    sku: variants[0]?.sku || null,
    url: `https://${SHOPIFY_STORE_URL}/products/${node.handle}`,
    availableForSale: node.availableForSale ?? true,
    tags: node.tags || [],
    source: 'shopify-alinda-decor',
    createdAt: new Date().toISOString(),
  };
}

async function main() {
  console.log(`\n📦 Importing from: ${SHOPIFY_STORE_URL}`);
  console.log(`🏷️  Collection: ${COLLECTION_HANDLE}\n`);

  const data = await fetchShopify(COLLECTION_QUERY, { handle: COLLECTION_HANDLE });
  const collection = data.collectionByHandle;

  if (!collection) {
    console.error(`❌ Collection "${COLLECTION_HANDLE}" not found!`);
    process.exit(1);
  }

  const products = collection.products.edges.map((e) => transformProduct(e.node));

  // Summary stats
  const vendors = [...new Set(products.map((p) => p.vendorName))];
  const currencies = [...new Set(products.map((p) => p.currency))];
  const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
  const avgPrice =
    products.reduce((sum, p) => sum + p.price, 0) / products.length || 0;
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];

  console.log('📊 Summary:');
  console.log(`   Products:    ${products.length}`);
  console.log(`   Vendors:     ${vendors.join(', ')}`);
  console.log(`   Categories:  ${categories.join(', ')}`);
  console.log(`   Currencies:  ${currencies.join(', ')}`);
  console.log(`   Total stock: ${totalStock.toLocaleString()} units`);
  console.log(`   Avg price:   ${avgPrice.toFixed(2)} THB`);
  console.log('');

  // Print product list
  console.log('='.repeat(80));
  products.forEach((p, i) => {
    console.log(`\n${i + 1}. ${p.name}`);
    console.log(`   ID:        ${p.id}`);
    console.log(`   Category:  ${p.category} / ${p.subCategory}`);
    console.log(`   Price:     ${p.currency} ${p.price.toLocaleString()}${p.originalPrice ? ` ~~${p.currency} ${p.originalPrice.toLocaleString()}~~` : ''}`);
    console.log(`   Stock:     ${p.stock} units`);
    console.log(`   Certified: ${p.certified ? '✅' : '❌'}`);
    console.log(`   Available: ${p.availableForSale ? '✅' : '❌'}`);
    console.log(`   Vendor:    ${p.vendorName}`);
    console.log(`   Images:    ${p.images.length}`);
    console.log(`   Source:    ${p.source}`);
  });

  // Format for direct import into marketplace localStorage / D1
  const importPayload = {
    collection: {
      title: collection.title || COLLECTION_HANDLE,
      source: `Shopify: ${SHOPIFY_STORE_URL}`,
      importedAt: new Date().toISOString(),
    },
    statistics: {
      totalProducts: products.length,
      totalStock,
      avgPrice: Math.round(avgPrice * 100) / 100,
      currencies,
      categories,
      vendors,
    },
    products,
  };

  const fileName = `shopify-${COLLECTION_HANDLE}-products.json`;
  writeFileSync(fileName, JSON.stringify(importPayload, null, 2));
  console.log(`\n💾 Saved ${products.length} products to ${fileName}`);
  console.log('   Ready for marketplace import via API or localStorage\n');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});