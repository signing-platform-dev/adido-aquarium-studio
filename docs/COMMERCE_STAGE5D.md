# AQUAFORM Stage 5D — Operations & Manual Communication Control

**2026-10-26.** Source implementation, isolated Cloudflare **database schema** verification and private Worker source deployment (**all release flags disabled; no public endpoint**). There is **no public website deployment** of Stages V1–V4 or commerce 5B–5D, no automatic customer messages, and no intake/finance operations enabled.

## Delivered in GitHub

### Private operations cockpit
- A mobile-responsive addition to the existing authenticated `/staff` dashboard. Uses the already existing Cloudflare Access-signed JWT and staff/manufacturer/finance allowlists.
- Aggregate operational reporting sourced directly from D1: status-grouped enquiry counts, count of open enquiries, open and overdue follow-up tasks, unsent communications, externally reported contacts and monthly enquiry counts (six most recent months). These are **operational records, not website traffic analytics**; no cookies, customer fingerprinting, session replay or third-party tracking added.
- Role-restricted follow-up queue: staff may assign a supported work item to staff, finance or manufacturer against a real enquiry; the assignee or staff may mark it completed with documented evidence, optimistically checked revision and audit event. An assignee cannot view another role's task queue.
- Five clearly labelled, fixed-purpose safe communication templates: enquiry acknowledgement, quotation available, order progress, handover review and internal manufacturer review. Templates never include secrets, an exact price, unverified installation date, identity assertions or contact details.
- Staff can generate **an unsent communication draft**, view its safe template preview, and record **actual manual external delivery** with an evidence reference. The platform **does not send email, WhatsApp, SMS, push, or social-platform messages** and doesn't integrate a delivery provider. Do not claim “notifications sent”; the state is `recorded_sent` only as a human-submitted external evidence record.
- Drafting is blocked when the request status does not support the template; `quote_available` additionally needs a manufacturer-approved quotation with a recorded external issue.
- A role-restricted audit log and revision checks prevent ordinary duplicate documentation; typed task/template allowlists and bound request JSON limit abuse. Mutable record changes and their corresponding audit entries are tied in one D1 `batch` transaction.

### Security and release controls
- Every operational route requires a verified authenticated role through the existing access-controlled commerce Worker. No admin operational route is reachable as an anonymous customer.
- All operational **writes** additionally require `BUSINESS_APPROVED=true`, `ENABLE_OPERATIONS_WRITES=true`, and same-origin request. Both flags are false or absent in all existing staging and example deployment settings. The code has **no outbound delivery adapter** even if both flags are enabled.
- No visitor name/email/telephone copied into communication or task records; only a ticket reference, template, role, channel, evidence reference and events. Contact information stays in the existing protected enquiry record, subject to future privacy and deletion policy. Avoid putting PII into free-text task notes/evidence.
- Privileged D1 changes remain subject to actual Cloudflare Access, configuration and documented manufacturer privacy agreements. A bearer JWT alone does not establish processing authority without the surrounding Cloudflare Access reverse proxy.

## New API endpoints (all under `/api/commerce/admin/operations`)

| Path | Method | Permitted use |
| --- | --- | --- |
| `/readiness` | GET | Role-authenticated flag status; outbound always disabled |
| `/summary` | GET | Aggregated statuses, tasks and contacts |
| `/templates` | GET | Safe template catalogue |
| `/communications` | GET | Staff or manufacturer-role, filtered appropriately |
| `/communications` | POST | Staff-only draft, versioned enquiry reference |
| `/communications/:id/preview` | GET | Staff-only safe text |
| `/communications/:id/record` | POST | Staff records genuine external delivery proof |
| `/communications/:id/cancel` | POST | Staff cancels a draft |
| `/tasks` | GET | Staff all, others assigned role only |
| `/tasks` | POST | Staff assigns supported work |
| `/tasks/:id/complete` | POST | Assignee or staff records evidence of completion |
| `/audit` | GET | Staff-only operational audit events |

## Cloudflare staging migration verification

The **existing non-public** `aquaform-commerce-staging` Cloudflare D1 database was confirmed to have **no customer or audit records** before applying the previously pending migrations. The following versioned migration files were then successfully applied, in order:
- `0002_manufacturer_orders.sql` — catalogue, external quotations, customer decision, milestones.
- `0003_commission_ledger.sql` — agreements, documented payments/refunds, ledger, payouts, finance audit.
- `0004_operations.sql` — communication records, operational tasks, operations audit.

All expected tables were confirmed present. A test used only a **synthetic** enquiry, one unsent communication record, an internal task and audit reference; read-back confirmed each and cleanup removed all test records. The subsequent query showed **zero enquiries, communications, tasks and ledger entries**. No real manufacturer rates, customer data, financial accounts or contact credentials were inserted.

**Critically:** A non-public commerce Worker has now been redeployed from source commit `ce68840a3d815b881b08b1a7a03c01b28709586a` with the 5B, 5C and 5D module set, a staging-only D1 binding and **all five commercial/operational release flags explicitly set to `false`**. Cloudflare reports `workers.dev` and preview URLs **disabled**, and there is no public route. Neither this code deployment nor the schema smoke test proves working end-user commerce: there are no real Cloudflare Access identities, Turnstile secrets or authorised staff accounts and no actual HTTPS staging endpoint to exercise the integrated Worker. The last customer-visible aquarium preview is still Stage 4B.

## Test coverage

Automated tests cover pure templates, false dates, invalid status/template pairings, no automatic outbound, role separation, operational statistics, real local SQLite migrations 0001–0004, transactional draft creation, duplicate rejection, recording external contacts and immutable audit, due dates, assignee task completion and optimistic concurrency, combined staff dashboard script syntax and Vite/TypeScript build.

**Open QA debt (updated 2026-10-26):** The Stage 5A–5D full lifecycle regression is **restored to required CI** and passes with signed synthetic JWTs, matching Turnstile mocks and actual local SQLite migrations. The Cloudflare Worker has since been privately redeployed with all business flags off. Live staging D1 transaction/race testing, actual Cloudflare Access/JWKS users, real Turnstile, a rate-limiting binding and salt, WAF, Ghana privacy/retention/deletion compliance, provider message opt-in and physical mobile QA remain unresolved. Do not treat `npm test` as production security certification.

## Next stage after a user says Continue

**Production Readiness & Integration QA:** update and restore the Stage 5A-to-5D full transactional integration test, protected private staging Worker code deployment (no public routes or customer intake), Cloudflare Access/Turnstile, user-specified contact and consent flows, measured mobile browser performance, legal/manufacturer image rights and business contracts. *Actual public launch and message automation require separate explicit real-world approvals and credentials.* Do not enable commerce simply because source tests pass.
