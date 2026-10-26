-- AQUAFORM Stage 5D — private operations. No external message transport,
-- tracking pixel, customer analytics beacon, email address or phone is duplicated.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS communication_records (
 id TEXT PRIMARY KEY,
 ticket TEXT NOT NULL REFERENCES enquiries(ticket),
 template TEXT NOT NULL CHECK(template IN ('enquiry_ack','quote_available','order_progress','handover_review','maker_review')),
 recipient TEXT NOT NULL CHECK(recipient IN ('customer','manufacturer')),
 channel TEXT NOT NULL CHECK(channel IN ('email','whatsapp','phone','in_person')),
 source_revision INTEGER NOT NULL CHECK(source_revision>=0),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','recorded_sent','cancelled')),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL,
 external_reference TEXT,
 delivered_by TEXT,
 delivered_at TEXT,
 revision INTEGER NOT NULL DEFAULT 0,
 UNIQUE(ticket,template,source_revision,recipient)
);
CREATE INDEX IF NOT EXISTS idx_comms_ticket ON communication_records(ticket,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comms_state ON communication_records(status,created_at DESC);
CREATE TABLE IF NOT EXISTS operations_tasks (
 id TEXT PRIMARY KEY,
 ticket TEXT NOT NULL REFERENCES enquiries(ticket),
 kind TEXT NOT NULL CHECK(kind IN ('review_enquiry','prepare_quote','follow_up','check_installation','reconcile_payment')),
 assignee TEXT NOT NULL CHECK(assignee IN ('staff','manufacturer','finance')),
 details TEXT NOT NULL,
 due_date TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','done','cancelled')),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL,
 completed_by TEXT,
 completion_evidence TEXT,
 completed_at TEXT,
 revision INTEGER NOT NULL DEFAULT 0,
 UNIQUE(ticket,kind,assignee,due_date)
);
CREATE INDEX IF NOT EXISTS idx_ops_tasks_due ON operations_tasks(status,due_date);
CREATE TABLE IF NOT EXISTS operations_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 subject_id TEXT NOT NULL,
 actor TEXT NOT NULL,
 action TEXT NOT NULL,
 details TEXT NOT NULL DEFAULT '',
 revision INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 UNIQUE(subject_id,action,revision)
);
CREATE INDEX IF NOT EXISTS idx_ops_audit_ref ON operations_audit(subject_id,id);
