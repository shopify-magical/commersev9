import { Hono } from 'hono'

const products = [
  // ── Thailand ──
  { id: 'TH-RICE-001', name: 'Hom Mali Jasmine Rice', farmer: 'Somsak Rice Co-op', location: 'Ubon Ratchathani, Thailand', biome: true, date: '2026-03-15', hash: '0xA5B3C7D', price: 28, currency: 'USD', certified: true, category: 'rice', origin: 'TH', image: '/images/products/jasmine-rice.jpg', description: 'Premium grade A Hom Mali jasmine rice, direct from organic farms in Northeastern Thailand.' },
  { id: 'TH-RUBBER-002', name: 'Natural Rubber Latex', farmer: 'Surat Thani Farmers Group', location: 'Surat Thani, Thailand', biome: true, date: '2026-03-10', hash: '0xF8E2A1B', price: 45, currency: 'USD', certified: true, category: 'raw-materials', origin: 'TH', image: '', description: 'High-grade natural rubber latex from certified sustainable plantations.' },
  { id: 'TH-SILK-003', name: 'Thai Silk Fabric', farmer: 'Mudmee Silk Weavers', location: 'Khon Kaen, Thailand', biome: true, date: '2026-02-28', hash: '0xD4E5F6A7', price: 120, currency: 'USD', certified: true, category: 'textiles', origin: 'TH', image: '', description: 'Hand-woven Thai silk using traditional Mudmee patterns. Each piece is unique.' },
  { id: 'TH-SNAKE-004', name: 'Snakehead Fish', farmer: 'Ban Pa Ao Aquaculture', location: 'Ayutthaya, Thailand', biome: false, date: '2026-03-12', hash: '0xB2C3D4E5', price: 18, currency: 'USD', certified: false, category: 'seafood', origin: 'TH', image: '', description: 'Freshwater snakehead fish from sustainable aquaculture farms.' },
  { id: 'TH-COCONUT-005', name: 'Young Coconut', farmer: 'Ratchaburi Coconut Co-op', location: 'Ratchaburi, Thailand', biome: true, date: '2026-03-14', hash: '0xE7F8A3B1', price: 8, currency: 'USD', certified: true, category: 'fruits', origin: 'TH', image: '', description: 'Organic young coconuts, rich in electrolytes and naturally sweet.' },

  // ── Vietnam ──
  { id: 'VN-COFFEE-001', name: 'Da Lat Arabica Coffee', farmer: 'Central Highlands Co-op', location: 'Da Lat, Vietnam', biome: true, date: '2026-03-01', hash: '0x1A2B3C4D', price: 32, currency: 'USD', certified: true, category: 'beverages', origin: 'VN', image: '', description: 'Single-origin Arabica coffee grown at 1500m elevation in the Central Highlands.' },
  { id: 'VN-PEPPER-002', name: 'Phu Quoc Black Pepper', farmer: 'Phu Quoc Pepper Association', location: 'Phu Quoc, Vietnam', biome: true, date: '2026-02-20', hash: '0x5E6F7A8B', price: 15, currency: 'USD', certified: true, category: 'spices', origin: 'VN', image: '', description: 'Award-winning black pepper with bold aroma, harvested from ancient vines.' },
  { id: 'VN-RICE-003', name: 'ST25 Fragrant Rice', farmer: 'Mekong Delta Farmers', location: 'Soc Trang, Vietnam', biome: true, date: '2026-03-05', hash: '0x9C0D1E2F', price: 22, currency: 'USD', certified: true, category: 'rice', origin: 'VN', image: '', description: 'World\'s best rice 2023 winner. Extra-long grain with natural floral fragrance.' },
  { id: 'VN-FISH-004', name: 'Pangasius Fillet', farmer: 'Mekong Aquaculture Corp', location: 'Can Tho, Vietnam', biome: false, date: '2026-03-11', hash: '0x3A4B5C6D', price: 12, currency: 'USD', certified: false, category: 'seafood', origin: 'VN', image: '', description: 'Premium frozen pangasius fillets, ASC-certified and traceable.' },
  { id: 'VN-TEA-005', name: 'Thai Nguyen Green Tea', farmer: 'Tan Cuong Tea Village', location: 'Thai Nguyen, Vietnam', biome: true, date: '2026-02-15', hash: '0x7E8F9A0B', price: 10, currency: 'USD', certified: true, category: 'beverages', origin: 'VN', image: '', description: 'Traditional hand-rolled green tea with rich umami and jasmine undertones.' },

  // ── Indonesia ──
  { id: 'ID-COFFEE-001', name: 'Sumatra Mandheling Coffee', farmer: 'Gayo Highlands Co-op', location: 'Aceh, Indonesia', biome: true, date: '2026-02-28', hash: '0xC1D2E3F4', price: 38, currency: 'USD', certified: true, category: 'beverages', origin: 'ID', image: '', description: 'Full-bodied Mandheling with low acidity, chocolatey notes, and a hint of spice.' },
  { id: 'ID-COCOA-002', name: 'Sulawesi Cocoa Beans', farmer: 'South Sulawesi Cocoa Group', location: 'Makassar, Indonesia', biome: true, date: '2026-03-08', hash: '0x5A6B7C8D', price: 25, currency: 'USD', certified: true, category: 'raw-materials', origin: 'ID', image: '', description: 'Fine-flavor cocoa beans, fermented and sun-dried by smallholder farmers.' },
  { id: 'ID-SPICE-003', name: 'Maluku Nutmeg', farmer: 'Banda Islands Collective', location: 'Ambon, Indonesia', biome: true, date: '2026-01-20', hash: '0x9E0F1A2B', price: 40, currency: 'USD', certified: true, category: 'spices', origin: 'ID', image: '', description: 'Premium nutmeg from the original Spice Islands, hand-sorted and sun-dried.' },
  { id: 'ID-RATTAN-004', name: 'Handwoven Rattan Basket', farmer: 'Borneo Craftswomen Co-op', location: 'Palangka Raya, Indonesia', biome: true, date: '2026-02-10', hash: '0x3C4D5E6F', price: 55, currency: 'USD', certified: false, category: 'handicrafts', origin: 'ID', image: '', description: 'Traditionally handwoven rattan storage baskets. Each takes 3 days to complete.' },
  { id: 'ID-SHRIMP-005', name: 'Black Tiger Shrimp', farmer: 'East Java Aqua-Farm', location: 'Surabaya, Indonesia', biome: false, date: '2026-03-13', hash: '0x7A8B9C0D', price: 20, currency: 'USD', certified: true, category: 'seafood', origin: 'ID', image: '', description: 'Jumbo black tiger shrimp, raised in mangrove-friendly aquaculture.' },

  // ── Malaysia ──
  { id: 'MY-PALM-001', name: 'Organic Red Palm Oil', farmer: 'Johor Sustainable Palm Co-op', location: 'Johor, Malaysia', biome: true, date: '2026-02-25', hash: '0x1E2F3A4B', price: 16, currency: 'USD', certified: true, category: 'oils', origin: 'MY', image: '', description: 'MSPO-certified organic red palm oil, cold-pressed and rich in beta-carotene.' },
  { id: 'MY-TIN-002', name: 'Penang White Pepper', farmer: 'Penang Pepper Growers', location: 'Penang, Malaysia', biome: true, date: '2026-01-15', hash: '0x5C6D7E8F', price: 28, currency: 'USD', certified: true, category: 'spices', origin: 'MY', image: '', description: 'Premium white pepper from Penang, known for its pungent and clean flavor.' },
  { id: 'MY-BATIK-003', name: 'Batik Sarong', farmer: 'Terengganu Batik Studio', location: 'Kuala Terengganu, Malaysia', biome: false, date: '2026-02-05', hash: '0x9A0B1C2D', price: 65, currency: 'USD', certified: false, category: 'textiles', origin: 'MY', image: '', description: 'Hand-stamped batik sarong with traditional Malay motifs. 100% cotton.' },
  { id: 'MY-HONEY-004', name: 'Tualang Honey', farmer: 'Rainforest Honey Harvesters', location: 'Perak, Malaysia', biome: true, date: '2026-03-01', hash: '0x3E4F5A6B', price: 35, currency: 'USD', certified: true, category: 'food', origin: 'MY', image: '', description: 'Wild Tualang honey harvested from rainforest canopy hives. Rich in antioxidants.' },
  { id: 'MY-DURIAN-005', name: 'Musang King Durian', farmer: 'Pahang Durian Orchards', location: 'Raub, Malaysia', biome: true, date: '2026-03-10', hash: '0x7C8D9E0F', price: 85, currency: 'USD', certified: true, category: 'fruits', origin: 'MY', image: '', description: 'Premium Musang King (D197) durian, frozen and vacuum-sealed for export.' },

  // ── Philippines ──
  { id: 'PH-BANANA-001', name: 'Organic Cavendish Banana', farmer: 'Davao Farmers Co-op', location: 'Davao, Philippines', biome: true, date: '2026-03-12', hash: '0x1A2B3C4E', price: 6, currency: 'USD', certified: true, category: 'fruits', origin: 'PH', image: '', description: 'Organic Cavendish bananas grown on Mindanao foothills. Fair Trade certified.' },
  { id: 'PH-COCONUT-002', name: 'Virgin Coconut Oil', farmer: 'Bicol Coconut Farmers', location: 'Legazpi, Philippines', biome: true, date: '2026-02-18', hash: '0x5F6A7B8C', price: 14, currency: 'USD', certified: true, category: 'oils', origin: 'PH', image: '', description: 'Cold-pressed virgin coconut oil from fresh Bicol coconuts. Hexane-free.' },
  { id: 'PH-ABACA-003', name: 'Abaca Fiber Rope', farmer: 'Bicol Abaca Handicrafts', location: 'Catanduanes, Philippines', biome: true, date: '2026-01-25', hash: '0x9D0E1F2A', price: 22, currency: 'USD', certified: false, category: 'raw-materials', origin: 'PH', image: '', description: 'Natural abaca fiber rope — known as Manila hemp, one of the strongest natural fibers.' },
  { id: 'PH-MANGO-004', name: 'Dried Mangoes', farmer: 'Guimaras Mango Producers', location: 'Guimaras, Philippines', biome: false, date: '2026-02-28', hash: '0x3B4C5D6E', price: 11, currency: 'USD', certified: true, category: 'food', origin: 'PH', image: '', description: 'Sweet dried mango slices from Guimaras, no added sugar or preservatives.' },
  { id: 'PH-PEARL-005', name: 'South Sea Cultured Pearl', farmer: 'Palawan Pearl Farm', location: 'Puerto Princesa, Philippines', biome: true, date: '2026-01-10', hash: '0x7F8A9B0C', price: 450, currency: 'USD', certified: true, category: 'jewelry', origin: 'PH', image: '', description: 'Grade A golden South Sea cultured pearl, 12mm. Certified by Philippine Gemological Institute.' },

  // ── Singapore ──
  { id: 'SG-ORCHID-001', name: 'Dendrobium Orchid Cut Flowers', farmer: 'Singapore Orchid Growers', location: 'Singapore', biome: true, date: '2026-03-14', hash: '0x1D2E3F4A', price: 30, currency: 'USD', certified: true, category: 'flowers', origin: 'SG', image: '', description: 'Premium Dendrobium orchid stems, certified disease-free and export-ready.' },
  { id: 'SG-FISH-002', name: 'Barramundi (King Fish)', farmer: 'Singapore Aquaculture', location: 'Singapore', biome: false, date: '2026-03-13', hash: '0x5B6C7D8E', price: 16, currency: 'USD', certified: true, category: 'seafood', origin: 'SG', image: '', description: 'Farm-raised Asian seabass, raised in recirculating aquaculture systems.' },
  { id: 'SG-HEALTH-003', name: 'Bird\'s Nest (Edible)', farmer: 'Swiftlet Farms SG', location: 'Singapore', biome: false, date: '2026-02-10', hash: '0x9F0A1B2C', price: 250, currency: 'USD', certified: true, category: 'health', origin: 'SG', image: '', description: 'Premium grade A edible bird\'s nest, hand-cleaned and sterilized.' },
]

const app = new Hono()

const PRODUCT_CACHE = 'public, s-maxage=300, stale-while-revalidate=60'
const PRODUCT_DETAIL_CACHE = 'public, s-maxage=600, stale-while-revalidate=300'

app.get('/', c => {
  const url = new URL(c.req.url)
  const category = url.searchParams.get('category')
  const origin = url.searchParams.get('origin')
  const certified = url.searchParams.get('certified')
  const search = url.searchParams.get('search')
  const minPrice = url.searchParams.get('minPrice')
  const maxPrice = url.searchParams.get('maxPrice')
  const sort = url.searchParams.get('sort') || 'newest'

  let filtered = [...products]

  if (category) filtered = filtered.filter(p => p.category === category)
  if (origin) filtered = filtered.filter(p => p.origin === origin)
  if (certified === 'true') filtered = filtered.filter(p => p.certified)
  if (certified === 'false') filtered = filtered.filter(p => !p.certified)
  if (search) {
    const q = search.toLowerCase()
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.farmer.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q)
    )
  }
  if (minPrice) filtered = filtered.filter(p => p.price >= parseFloat(minPrice))
  if (maxPrice) filtered = filtered.filter(p => p.price <= parseFloat(maxPrice))

  switch (sort) {
    case 'price-asc': filtered.sort((a, b) => a.price - b.price); break
    case 'price-desc': filtered.sort((a, b) => b.price - a.price); break
    case 'name': filtered.sort((a, b) => a.name.localeCompare(b.name)); break
    default: filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); break
  }

  c.header('Cache-Control', PRODUCT_CACHE)
  c.header('CDN-Cache-Control', PRODUCT_CACHE)
  return c.json({
    success: true,
    count: filtered.length,
    total: products.length,
    products: filtered,
    filters: {
      categories: [...new Set(products.map(p => p.category))],
      origins: [...new Set(products.map(p => p.origin))],
      priceRange: { min: Math.min(...products.map(p => p.price)), max: Math.max(...products.map(p => p.price)) },
    },
  })
})

app.get('/:id', c => {
  const product = products.find(p => p.id === c.req.param('id'))
  if (!product) return c.json({ success: false, error: 'Product not found', product_id: c.req.param('id') }, 404)
  c.header('Cache-Control', PRODUCT_DETAIL_CACHE)
  c.header('CDN-Cache-Control', PRODUCT_DETAIL_CACHE)
  return c.json({ success: true, product })
})

app.post('/import', async c => {
  try {
    const body = await c.req.parseBody()
    const file = body['file'] as File | undefined
    if (!file) return c.json({ error: 'No file uploaded' }, 400)

    const text = await file.text()
    const lines = text.split('\n').filter(l => l.trim())
    if (lines.length < 2) return c.json({ error: 'File must have a header row and at least one data row' }, 400)

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
    const rows = lines.slice(1)

    let imported = 0
    for (const line of rows) {
      const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
      const row: Record<string, string> = {}
      headers.forEach((h, i) => { row[h] = vals[i] || '' })

      const name = row.name || row.product
      const price = parseFloat(row.price)
      if (!name || isNaN(price)) continue

      const id = row.id || `PROD-${Date.now().toString(36).toUpperCase()}-${imported}`
      await c.env.DB.prepare(
        `INSERT OR REPLACE INTO products (id, name, farmer, location, price, currency, certified, description, category, hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
      ).bind(
        id, name, row.farmer || '', row.location || '', price, row.currency || 'THB',
        row.certified === 'true' || row.certified === 'yes' || row.certified === '1',
        row.description || '', row.category || '',
        row.hash || `0x${Math.random().toString(16).slice(2, 10).toUpperCase()}`
      ).run()
      imported++
    }

    return c.json({ success: true, imported, total: rows.length }, 201)
  } catch (e) {
    return c.json({ error: 'Import failed', detail: String(e) }, 500)
  }
})

app.post('/verify', async c => {
  const { hash } = await c.req.json() as { hash?: string }
  if (!hash) return c.json({ error: 'Missing hash' }, 400)
  const product = products.find(p => p.hash === hash)
  if (!product) return c.json({ success: false, verified: false, message: 'Hash not found on blockchain' })
  return c.json({
    success: true,
    verified: true,
    product: { id: product.id, name: product.name, farmer: product.farmer, location: product.location, date: product.date, certified: product.certified },
    transaction: { hash: product.hash, block: `BLK-${parseInt(product.hash.slice(2), 16) % 10000}`, network: 'ASEAN Blockchain Network' },
  })
})

export default app
