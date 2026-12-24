import { join } from 'node:path'

import Database from 'better-sqlite3'

const dbPath = process.env.DATABASE_PATH ?? join(process.cwd(), 'dev.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  phone TEXT,
  business_name TEXT NOT NULL,
  website TEXT,
  name TEXT NOT NULL,
  form_fields TEXT NOT NULL, -- JSON string, immutable
  enrichment_data TEXT, -- JSON string
  status TEXT NOT NULL DEFAULT 'NEW',
  source TEXT NOT NULL DEFAULT 'rankings-widget',
  county TEXT NOT NULL,
  tenant_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS enrichment_events (
  id TEXT PRIMARY KEY,
  lead_id TEXT NOT NULL,
  type TEXT NOT NULL,
  data TEXT,
  success INTEGER NOT NULL,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_county ON leads(county);
CREATE INDEX IF NOT EXISTS idx_leads_tenant ON leads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leads_email_business_created ON leads(email, business_name, created_at);
CREATE INDEX IF NOT EXISTS idx_enrichment_lead ON enrichment_events(lead_id);
CREATE INDEX IF NOT EXISTS idx_enrichment_type ON enrichment_events(type);
`)

export { db }
