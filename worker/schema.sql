-- D1 Database Schema for ASEAN Marketplace API

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'THB',
  method TEXT NOT NULL DEFAULT 'promptpay',
  note TEXT DEFAULT '',
  ppId TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  country TEXT,
  city TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT,
  verified INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  payment_id TEXT,
  items TEXT DEFAULT '[]',
  total REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'THB',
  customer_name TEXT DEFAULT '',
  customer_email TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
);

CREATE TABLE IF NOT EXISTS merchants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  promptpay_id TEXT DEFAULT '',
  api_key TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created ON payments(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
