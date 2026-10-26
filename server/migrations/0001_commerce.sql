-- AQUAFORM Stage 5A: Cloudflare D1 schema; apply explicitly, never to production by default.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  design_json TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK(status IN ('new','reviewing','quoted','accepted','in_production','ready','completed','closed')),
  quote_json TEXT,
  quote_status TEXT NOT NULL DEFAULT 'none'
    CHECK(quote_status IN ('none','draft','approved')),
  approved_by TEXT,
  approval_reference TEXT,
  approved_at TEXT,
  revision INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY(ticket) REFERENCES enquiries(ticket)
);
CREATE INDEX IF NOT EXISTS idx_audit_ticket ON audit_log(ticket,created_at);
