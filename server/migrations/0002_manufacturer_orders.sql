-- AQUAFORM Stage 5B. Non-public staging migration: no live products or customer data.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS catalogue_products (
 sku TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 family TEXT NOT NULL CHECK(family IN ('compact','statement','integrated')),
 description TEXT NOT NULL DEFAULT '',
 specification TEXT NOT NULL,
 approval_status TEXT NOT NULL DEFAULT 'draft'
   CHECK(approval_status IN ('draft','approved','withdrawn')),
 manufacturer_approved_by TEXT,
 manufacturer_evidence TEXT,
 approved_at TEXT,
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_catalogue_approved ON catalogue_products(approval_status,updated_at DESC);

-- An issue event records evidence of *manual external delivery*, not that email
-- or WhatsApp was sent by this application. One immutable issue per quote.
CREATE TABLE IF NOT EXISTS quote_deliveries (
 ticket TEXT PRIMARY KEY REFERENCES enquiries(ticket) ON DELETE CASCADE,
 quote_hash TEXT NOT NULL,
 channel TEXT NOT NULL CHECK(channel IN ('email','whatsapp','in_person','other')),
 external_reference TEXT NOT NULL,
 recorded_by TEXT NOT NULL,
 recorded_at TEXT NOT NULL
);

-- Customer possession of a private receipt token permits a request to accept,
-- but is not legally verified identification or a manufacturer order.
CREATE TABLE IF NOT EXISTS customer_decisions (
 ticket TEXT PRIMARY KEY REFERENCES enquiries(ticket) ON DELETE CASCADE,
 quote_hash TEXT NOT NULL,
 decision TEXT NOT NULL CHECK(decision IN ('accept','decline')),
 recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS production_milestones (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 ticket TEXT NOT NULL REFERENCES enquiries(ticket) ON DELETE CASCADE,
 stage TEXT NOT NULL CHECK(stage IN ('materials_reviewed','fabrication_started','quality_review','ready_for_handover','handover_recorded')),
 evidence TEXT NOT NULL,
 recorded_by TEXT NOT NULL,
 recorded_at TEXT NOT NULL,
 UNIQUE(ticket,stage)
);
CREATE INDEX IF NOT EXISTS idx_milestones_ticket ON production_milestones(ticket,id);
