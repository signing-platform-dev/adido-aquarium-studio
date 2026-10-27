# AQUAFORM Stage 12 — Protected Worker Promotion and Browser Authentication Gate
**27 October 2026**

## Live deployment result
AQUAFORM's private commerce staging Worker has now been promoted from the older application version `7ba0470e-a391-4654-bffa-eb7c539947e8` to **`a5bebd10-037a-4eae-9cfb-a15f0b6cbf9f`** at **100% of routed traffic**, deployment `8017d6c9-70dd-4601-87fc-48314d539580`. The new immutable version contains all **13** local ESM modules and binding `STAGING_SOURCE_COMMIT=625c6ae96e42c6e08032241ce877d45352c52bfd`, the exact verified source code revision (subsequent commits are tests/docs, not a different shipped commerce codebase).

**Verified by live Cloudflare API readback after deployment:**
- Cloudflare Access is still attached to the entire `worker` destination; only the single preauthorised administrator email policy is present, with action `allow`.
- `workers.dev` stays available **behind that Access login**, not a public customer storefront. Preview URLs are off. No custom public customer domain.
- All six commercial safety flags remain `false`, including `BUSINESS_APPROVED` and `ENABLE_OPERATIONS_WRITES`. D1 binding remains linked to the original staging DB.
- Read-only database counts: zero enquiries, communications, tasks, and payment-evidence rows; no D1 mutations were made.
- Independent anonymous browser checks against `/staff`, `/api/commerce/admin/readiness`, and `/api/commerce/config` all returned `login_required`. This confirms denied anonymous access, *not* successful administrator login.

## CI / monitoring improvements
The anonymous smoke script now covers the new `/api/commerce/admin/readiness` path as well. It deliberately uses only cookie-free, token-free GETs without response-body access, cannot submit customer data, and fails if a target returns 200/404/5xx or an unrecognized login redirect. The separate GitHub Action will run on push to main and can be re-run manually to catch an accidentally exposed staff endpoint. CI tests retain synthetic, cryptographically signed authorization checks.

## Important remaining manual verification
The actual account holder must open the protected [staff dashboard](https://aquaform-commerce-staging.adidogroup.workers.dev/staff) in their own browser and sign in through Cloudflare Access. After login, verify the dashboard renders, not application-layer 401. Next check the read-only release status panel and `/api/commerce/admin/readiness` response. If login fails, **do not remove Access or turn on commerce flags** to fix it. Inspect JWT header/issuer verification, access policy identity and `ctx.access` compatibility.

## Safe rollback
If unexpected behavior occurs after authorized login, roll back only the private commerce Worker deployment to version `7ba0470e-a391-4654-bffa-eb7c539947e8` at 100%, preserving the current Access policy, disabled commercial flags and staging DB. The visually separate V8 public design review Worker remains unchanged.

## No launch authorization
The public 3D designer has no new live commerce capability. No payment processing, orders, messages, customer information intake, supplier claims or external marketing is enabled.
