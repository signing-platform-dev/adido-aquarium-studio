# Stage 31 — AQUAFORM privacy and legal launch gates
**Source checkpoint: 2026-10-27. This is an internal readiness checklist, NOT a final legal opinion, signed manufacturer agreement or production privacy policy.**

## Implemented for the non-commercial preview
- A third, static, **noindex** page `/privacy/` explains local browser designs, the room-planner photo flow, optional downloaded AI weights, third-party fonts, WhatsApp sharing and incomplete commercial approvals. Source: `privacy/index.html`, `src/privacy/main.ts`.
- Explicit opt-in deletion removes **only two** AQUAFORM localStorage entries for the current site origin: current saved aquarium and the eight-slot gallery. Source: `src/state/localData.ts`; tests `tests/privacy-local-stage31.test.ts`. It cannot erase separate downloads, browser-cached ML weights, service logs, other domains, clipboard copies or a later real commerce database.
- Open studio tabs react to a deleted draft storage event without re-saving the prior design. Optional WhatsApp handoff now requires a separate yes/no confirmation.
- The visual Worker serves the privacy page with the same noindex, no-POST, no-backend rules; KV release manifest preparation requires and checks all three HTML pages. No real production preview was re-deployed in this stage.
- **No consent banner is simulated:** there is no verified analytics consent-management configuration or legal basis for additional trackers. User-initiated depth download and browser-based local processing remain distinct.

## Business decisions and independent approvals required before enabling real transactions
1. Verify the actual operating legal entity, address and privacy/business contact details; assign responsible controller/processor roles with the manufacturer and hosting providers.
2. Obtain jurisdiction-specific review of applicable privacy, consumer, advertising and payment duties. Do **not** treat these preview words as a substitute for Ghanaian and any customer-destination legal review.
3. Approve and publish a versioned **final** privacy notice covering purpose, lawful basis, collected fields, vendor recipients, international transfers, exact retention triggers and duration, access/correction/deletion process, safeguards, and rights contact.
4. Record a data map and retention/deletion process for quotations, customer tickets and secrets, quote revisions, manufacturer documents, correspondence, operational audit logs, backup copies and financial/commission records. Test a deletion request without violating any separately required preservation duty.
5. Independently sign Adido–manufacturer commercial and data-handling terms: legal attribution, image/GLB/photo rights, customer residence/person consent, manufacturer engineering sign-off, delivery and service territory, warranty/returns, quote authority, complaint escalation, and the commission/refund schedule. Do not invent terms or assume prior informal permission is a licence.
6. Complete Cloudflare Access identity/permission verification, least-privilege D1 bindings, abuse/rate limits, human verification, credential rotation, off-by-default commercial release flags, incident response and tested backups/restores.
7. Perform the actual end-to-end browser/Android privacy and checkout acceptance tests. Approval is **not** established merely by a passing source test.
8. Verify the final privacy URL, consent-version record and notice-to-form content before unlocking any quotation intake. No payment or orders before the independent commercial gates.

## Review evidence to collect separately
Approved company details and notice version; legal sign-off and date; processor/vendor inventory; signed manufacturer contract references; image/model licence+consent registry and hashes; retention table; role matrix; privacy request workflow test results; customer/phone/browser acceptance evidence; change-controlled production release authorization. Keep private names, signatures and customer data **out of GitHub and public KV**.

**Current decision:** Not approved for real data intake, real media publication, manufacturer product promises, payments, or commercial launch.
