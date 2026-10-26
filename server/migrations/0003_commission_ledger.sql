-- AQUAFORM Stage 5C: no rate is preconfigured, no live payout may be initiated here.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS commission_agreements (
 reference TEXT PRIMARY KEY,
 partner TEXT NOT NULL,
 basis TEXT NOT NULL CHECK(basis='gross_verified_receipts'),
 rate_bps INTEGER NOT NULL CHECK(rate_bps BETWEEN 1 AND 10000),
 effective_from TEXT NOT NULL,
 effective_to TEXT,
 owner_evidence TEXT NOT NULL,
 manufacturer_evidence TEXT,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','retired')),
 drafted_by TEXT NOT NULL,
 activated_by TEXT,
 created_at TEXT NOT NULL,
 activated_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_commission_contract
 ON commission_agreements(status) WHERE status='active';
CREATE TABLE IF NOT EXISTS verified_payment_events (
 event_id TEXT PRIMARY KEY,
 ticket TEXT NOT NULL REFERENCES enquiries(ticket),
 agreement_reference TEXT NOT NULL REFERENCES commission_agreements(reference),
 kind TEXT NOT NULL CHECK(kind IN ('receipt','refund')),
 amount_minor INTEGER NOT NULL CHECK(amount_minor>0),
 currency TEXT NOT NULL DEFAULT 'GHS' CHECK(currency='GHS'),
 original_event TEXT REFERENCES verified_payment_events(event_id),
 external_reference TEXT NOT NULL UNIQUE,
 finance_proof TEXT NOT NULL,
 entered_by TEXT NOT NULL,
 recorded_at TEXT NOT NULL,
 manufacturer_evidence TEXT,
 verified_by TEXT,
 verified_at TEXT,
 refund_version INTEGER NOT NULL DEFAULT 0,
 last_refund_event TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified')),
 CHECK((kind='receipt' AND original_event IS NULL) OR (kind='refund' AND original_event IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_verified_payments_ticket ON verified_payment_events(ticket,recorded_at);
CREATE TABLE IF NOT EXISTS commission_ledger (
 event_id TEXT PRIMARY KEY REFERENCES verified_payment_events(event_id),
 ticket TEXT NOT NULL REFERENCES enquiries(ticket),
 agreement_reference TEXT NOT NULL REFERENCES commission_agreements(reference),
 rate_bps INTEGER NOT NULL,
 commission_minor INTEGER NOT NULL,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_commission_ticket ON commission_ledger(ticket);
CREATE TABLE IF NOT EXISTS commission_payouts (
 payout_id TEXT PRIMARY KEY,
 reference TEXT NOT NULL UNIQUE,
 amount_minor INTEGER NOT NULL CHECK(amount_minor>0),
 currency TEXT NOT NULL DEFAULT 'GHS' CHECK(currency='GHS'),
 proof TEXT NOT NULL,
 submitted_by TEXT NOT NULL,
 manufacturer_confirmed_by TEXT,
 manufacturer_evidence TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed')),
 submitted_at TEXT NOT NULL,
 confirmed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_commission_payout_status ON commission_payouts(status);
CREATE TABLE IF NOT EXISTS commission_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 reference TEXT NOT NULL,
 actor TEXT NOT NULL,
 action TEXT NOT NULL,
 details TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_commission_audit ON commission_audit(reference,created_at);
