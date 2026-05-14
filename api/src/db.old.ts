import { Pool, QueryResultRow } from 'pg'

const pool = new Pool({
  host: process.env.PGHOST || 'db',
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE || 'asean_marketplace',
  user: process.env.PGUSER || 'asean',
  password: process.env.PGPASSWORD || 'asean_secret',
})

export async function query(sql: string, params?: any[]): Promise<QueryResultRow[]> {
  const result = await pool.query(sql, params)
  return result.rows
}

export async function queryFirst(sql: string, params?: any[]): Promise<QueryResultRow | null> {
  const rows = await query(sql, params)
  return rows[0] || null
}

// D1-compatible wrapper
export const DB = {
  prepare: (sql: string) => ({
    bind: (...params: any[]) => ({
      run: async () => {
        const result = await pool.query(sql, params)
        return { meta: { changes: result.rowCount || 0 } }
      },
      first: async () => {
        const result = await pool.query(sql, params)
        return result.rows[0] || null
      },
      all: async () => {
        const result = await pool.query(sql, params)
        return { results: result.rows }
      },
    }),
  }),
}

export async function initSchema(): Promise<void> {
  const sql = `
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'THB',
      method TEXT NOT NULL DEFAULT 'promptpay',
      note TEXT DEFAULT '',
      "ppId" TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      country TEXT,
      city TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      paid_at TIMESTAMPTZ,
      verified INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      payment_id TEXT REFERENCES payments(id),
      vendor_id TEXT DEFAULT '',
      items JSONB DEFAULT '[]',
      total REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'THB',
      customer_name TEXT DEFAULT '',
      customer_email TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
    CREATE INDEX IF NOT EXISTS idx_payments_created ON payments(created_at);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_vendor ON orders(vendor_id);
    CREATE TABLE IF NOT EXISTS jobs (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT,
      location TEXT,
      salary_range TEXT,
      job_type TEXT,
      source_url TEXT UNIQUE,
      source_name TEXT,
      category TEXT,
      country_code TEXT,
      posted_date TIMESTAMP,
      scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      is_active BOOLEAN DEFAULT true,
      metadata JSONB
    );
    CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
    CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location);
    CREATE INDEX IF NOT EXISTS idx_jobs_posted_date ON jobs(posted_date DESC);

    CREATE TABLE IF NOT EXISTS vendors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT DEFAULT '',
      owner_id TEXT DEFAULT '',
      domain TEXT DEFAULT '',
      api_key TEXT DEFAULT '',
      config JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_vendors_type ON vendors(type);

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      vendor_id TEXT NOT NULL DEFAULT 'marketplace',
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'THB',
      category TEXT DEFAULT '',
      sub_category TEXT DEFAULT '',
      tags JSONB DEFAULT '[]',
      status TEXT DEFAULT 'active',
      certified BOOLEAN DEFAULT false,
      image TEXT DEFAULT '',
      attributes JSONB DEFAULT '{}',
      stock INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_products_vendor ON products(vendor_id);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_certified ON products(certified);
    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

    CREATE TABLE IF NOT EXISTS carriers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL DEFAULT 'courier',
      logo TEXT DEFAULT '',
      countries TEXT[] DEFAULT '{}',
      supported_services JSONB DEFAULT '[]',
      config JSONB DEFAULT '{}',
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_carriers_active ON carriers(active);

    CREATE TABLE IF NOT EXISTS shipments (
      id TEXT PRIMARY KEY,
      order_id TEXT REFERENCES orders(id),
      vendor_id TEXT DEFAULT '',
      carrier_id TEXT REFERENCES carriers(id),
      service_level TEXT DEFAULT '',
      tracking_number TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      sender_name TEXT DEFAULT '',
      sender_address TEXT DEFAULT '',
      sender_phone TEXT DEFAULT '',
      sender_country TEXT DEFAULT 'TH',
      recipient_name TEXT DEFAULT '',
      recipient_address TEXT DEFAULT '',
      recipient_phone TEXT DEFAULT '',
      recipient_country TEXT DEFAULT '',
      recipient_province TEXT DEFAULT '',
      recipient_city TEXT DEFAULT '',
      recipient_postal_code TEXT DEFAULT '',
      package_description TEXT DEFAULT '',
      package_weight_kg REAL DEFAULT 0,
      package_length_cm REAL DEFAULT 0,
      package_width_cm REAL DEFAULT 0,
      package_height_cm REAL DEFAULT 0,
      estimated_cost REAL DEFAULT 0,
      actual_cost REAL DEFAULT 0,
      currency TEXT DEFAULT 'THB',
      estimated_delivery_date TIMESTAMPTZ,
      actual_delivery_date TIMESTAMPTZ,
      picked_up_at TIMESTAMPTZ,
      tracking_events JSONB DEFAULT '[]',
      label_url TEXT DEFAULT '',
      waybill_url TEXT DEFAULT '',
      metadata JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_vendor ON shipments(vendor_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_carrier ON shipments(carrier_id);
    CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
    CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);

    INSERT INTO carriers (id, name, code, type, countries, supported_services, config) VALUES
      ('carr-flash', 'Flash Express', 'flash', 'courier', ARRAY['TH'], '[{"id":"standard","name":"Standard Delivery","days":"1-3"},{"id":"express","name":"Express Delivery","days":"Same Day"}]', '{}'),
      ('carr-kerry', 'Kerry Express', 'kerry', 'courier', ARRAY['TH'], '[{"id":"standard","name":"Standard Delivery","days":"1-3"},{"id":"express","name":"Express Delivery","days":"1-2"}]', '{}'),
      ('carr-jnt', 'J&T Express', 'jnt', 'courier', ARRAY['TH','VN','MY','ID','PH','SG'], '[{"id":"standard","name":"Standard Delivery","days":"2-5"},{"id":"express","name":"Express Delivery","days":"1-3"}]', '{}'),
      ('carr-thp', 'Thailand Post', 'thailand_post', 'postal', ARRAY['TH'], '[{"id":"registered","name":"Registered Mail","days":"3-7"},{"id":"ems","name":"EMS Express","days":"1-2"}]', '{}'),
      ('carr-grab', 'GrabExpress', 'grabexpress', 'courier', ARRAY['TH','VN','MY','SG','PH','ID'], '[{"id":"same_day","name":"Same Day Delivery","days":"Same Day"},{"id":"next_day","name":"Next Day Delivery","days":"1"}]', '{}'),
      ('carr-lalamove', 'Lalamove', 'lalamove', 'courier', ARRAY['TH','MY','SG','PH','ID','VN'], '[{"id":"motorcycle","name":"Motorcycle","days":"Same Day"},{"id":"car","name":"Car","days":"Same Day"},{"id":"truck","name":"Truck","days":"Same Day"}]', '{}'),
      ('carr-ghn', 'Giao Hang Nhanh', 'ghn', 'courier', ARRAY['VN'], '[{"id":"standard","name":"Standard","days":"2-4"},{"id":"express","name":"Express","days":"1-2"}]', '{}'),
      ('carr-jne', 'JNE', 'jne', 'courier', ARRAY['ID'], '[{"id":"regular","name":"Regular","days":"3-7"},{"id":"yes","name":"YES Express","days":"1-3"}]', '{}')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO vendors (id, name, type, description) VALUES
      ('vendor-agri', 'ASEAN AgriHub', 'agri', 'Certified agricultural products — rice, rubber, spices, fruits, seafood'),
      ('vendor-livestock', 'ASEAN Livestock Co-op', 'livestock', 'Premium livestock — cattle, poultry, swine, aquaculture, dairy'),
      ('vendor-retail', 'ASEAN Artisans', 'retail', 'Handicrafts, textiles, and retail goods from local artisans')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO products (vendor_id, id, name, description, price, currency, category, sub_category, certified, attributes, stock) VALUES
      ('vendor-agri', 'AGR-RICE-001', 'Hom Mali Jasmine Rice', 'Premium grade A jasmine rice from organic farms in Ubon Ratchathani.', 28, 'USD', 'crops', 'rice', true, '{"farmer":"Somsak Rice Co-op","location":"Ubon Ratchathani, Thailand","biome":true,"hash":"0xA5B3C7D","harvestDate":"2026-03-15","organic":true}', 500),
      ('vendor-agri', 'AGR-RUBBER-001', 'Natural Rubber Latex', 'High-grade field latex from certified Surat Thani plantations, 60% DRC.', 42, 'USD', 'raw-materials', 'rubber-latex', true, '{"farmer":"Surat Thani Farmers Group","location":"Surat Thani, Thailand","biome":true,"hash":"0xF8E2A1B","grade":"A","drc":"60%","processing":"field-latex","useCase":"gloves, condoms, adhesives"}', 200),
      ('vendor-agri', 'AGR-RUBBER-002', 'RSS3 Smoked Sheet', 'Ribbed smoked sheet rubber grade RSS3, consistent quality for tire manufacturing.', 38, 'USD', 'raw-materials', 'rubber-sheet', true, '{"farmer":"Songkhla Rubber Co-op","location":"Songkhla, Thailand","biome":true,"hash":"0xC4D9E5F2","grade":"RSS3","color":"light amber","moisture":"0.5%","useCase":"tires, tubes, conveyor belts"}', 150),
      ('vendor-agri', 'AGR-COFFEE-001', 'Da Lat Arabica Coffee', 'Single-origin Arabica grown at 1500m in Vietnam Central Highlands.', 32, 'USD', 'beverages', 'coffee', true, '{"farmer":"Central Highlands Co-op","location":"Da Lat, Vietnam","biome":true,"hash":"0x1A2B3C4D","roast":"medium","certification":"Fair Trade"}', 150),
      ('vendor-agri', 'AGR-PEPPER-001', 'Phu Quoc Black Pepper', 'Award-winning black pepper from ancient vines on Phu Quoc island.', 15, 'USD', 'spices', 'pepper', true, '{"farmer":"Phu Quoc Pepper Association","location":"Phu Quoc, Vietnam","biome":true,"hash":"0x5E6F7A8B","grade":"premium","harvestDate":"2026-02-20"}', 300),
      ('vendor-livestock', 'LVST-BEEF-001', 'Brahman Breeding Bull', 'Registered Thai Brahman bull, 18 months, excellent breeding stock.', 2500, 'USD', 'livestock', 'cattle', true, '{"breed":"Thai Brahman","age":"18 months","weight":650,"healthStatus":"excellent","vaccinated":true,"vetCertified":true}', 5),
      ('vendor-livestock', 'LVST-CHICK-001', 'Free-Range Native Chicken', 'Thai native chicken (Kai Ban), 12 weeks, free-range, organic feed.', 8, 'USD', 'livestock', 'poultry', true, '{"breed":"Thai Native (Kai Ban)","age":"12 weeks","weight":1.8,"healthStatus":"healthy","feedType":"organic"}', 200),
      ('vendor-livestock', 'LVST-FISH-001', 'Tilapia Fingerlings', 'GIFT strain tilapia fingerlings, 2-3 inches, disease-free.', 0.5, 'USD', 'aquaculture', 'tilapia', false, '{"species":"GIFT Tilapia","size":"2-3 inches","age":"4 weeks","waterType":"freshwater"}', 5000),
      ('vendor-livestock', 'LVST-MILK-001', 'Fresh Raw Cow Milk', 'Farm-fresh Holstein milk, pasteurized, delivered chilled.', 3, 'USD', 'dairy', 'milk', true, '{"breed":"Holstein-Friesian","fatContent":"3.5%","pasteurized":true,"shelfLife":"7 days"}', 800),
      ('vendor-livestock', 'LVST-GOAT-001', 'Anglo-Nubian Breeding Goat', 'Purebred Anglo-Nubian buck, excellent conformation for breeding.', 1200, 'USD', 'livestock', 'goat', true, '{"breed":"Anglo-Nubian","age":"36 months","weight":90,"healthStatus":"excellent","vetCertified":true,"feedType":"pasture-raised"}', 2),
      ('vendor-retail', 'RET-SILK-001', 'Thai Silk Scarf', 'Hand-woven Mudmee silk scarf from Khon Kaen.', 65, 'USD', 'textiles', 'silk', false, '{"material":"100% Thai silk","pattern":"Mudmee","color":"golden","craftsman":"Mudmee Silk Weavers","location":"Khon Kaen, Thailand"}', 30),
      ('vendor-retail', 'RET-BATIK-001', 'Batik Sarong', 'Hand-stamped batik sarong, traditional Malay motifs, 100% cotton.', 45, 'USD', 'textiles', 'batik', false, '{"material":"100% cotton","pattern":"traditional Malay","color":"blue","technique":"hand-stamped"}', 25),
      ('vendor-retail', 'RET-BASKET-001', 'Rattan Storage Basket', 'Handwoven rattan basket from Borneo, 3 days craft per piece.', 55, 'USD', 'handicrafts', 'basketry', false, '{"material":"natural rattan","dimensions":"40x30x25cm","craftsman":"Borneo Craftswomen Co-op","location":"Palangka Raya, Indonesia"}', 15),
      ('vendor-retail', 'RET-PEARL-001', 'South Sea Cultured Pearl', 'Grade A golden South Sea pearl, 12mm, PGI certified.', 450, 'USD', 'jewelry', 'pearls', true, '{"grade":"A","size":"12mm","color":"golden","farm":"Palawan Pearl Farm","location":"Puerto Princesa, Philippines"}', 10),
      ('vendor-retail', 'RET-COFFEE-001', 'Liberica Coffee Beans', 'Rare Liberica beans from Kelantan, fruity and smoky profile, 500g.', 22, 'USD', 'beverages', 'coffee', false, '{"varietal":"Liberica","origin":"Kelantan, Malaysia","roast":"dark","weight":"500g","flavor":"fruity, smoky, floral"}', 80)
    ON CONFLICT (id) DO NOTHING;

    CREATE TABLE IF NOT EXISTS subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT DEFAULT '',
      source TEXT DEFAULT 'marketplace',
      metadata JSONB DEFAULT '{}',
      subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      confirmed BOOLEAN DEFAULT false,
      unsubscribed_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);
    CREATE INDEX IF NOT EXISTS idx_subscribers_source ON subscribers(source);
  `
  await pool.query(sql)
  console.log('Database schema initialized')
}
