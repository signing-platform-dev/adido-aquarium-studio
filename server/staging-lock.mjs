/**
 * Static guard for the commerce staging *example*, not an assessment of live Cloudflare.
 * Live Access, routing, Workers secrets and policies require separate API checks.
 * This module never uploads, activates, or processes customer data.
 */
export const STAGING_RELEASE_FLAGS = Object.freeze([
  'BUSINESS_APPROVED',
  'ENABLE_REQUEST_INTAKE',
  'ENABLE_CUSTOMER_QUOTE_PORTAL',
  'ENABLE_CUSTOMER_TRACKING',
  'ENABLE_COMMISSION_OPERATIONS',
  'ENABLE_OPERATIONS_WRITES'
]);

const UNCONFIGURED = Object.freeze([
  'PUBLIC_SITE_ORIGIN', 'PRIVACY_POLICY_URL', 'TURNSTILE_SITEKEY',
  'TURNSTILE_EXPECTED_HOSTNAME', 'ACCESS_TEAM_DOMAIN', 'ACCESS_AUD',
  'STAFF_EMAILS', 'MANUFACTURER_EMAILS', 'FINANCE_EMAILS'
]);

export function parseStagingJsonc(source) {
  // This repository's template uses full-line // comments only; do not strip URL literals.
  return JSON.parse(String(source).replace(/^\s*\/\/[^\n]*(?:\n|$)/gm, ''));
}

export function inspectLockedStaging(config) {
  const errors = [];
  const check = (condition, problem) => { if (!condition) errors.push(problem); };
  check(config?.name === 'aquaform-commerce-staging', 'Wrong staging Worker name');
  check(config?.workers_dev === false, 'workers_dev must be explicitly false');
  check(config?.preview_urls === false, 'preview_urls must be explicitly false');
  check(config?.route === undefined && config?.routes === undefined &&
    config?.custom_domain === undefined, 'No public routes or custom domain in staging');
  check(config?.main === './commerce-worker.mjs', 'Expected private commerce Worker entrypoint');
  check(Array.isArray(config?.d1_databases) && config.d1_databases.length === 1 &&
    config.d1_databases[0]?.binding === 'DB', 'Expected isolated D1 DB binding');
  const vars = config?.vars;
  check(!!vars && typeof vars === 'object' && !Array.isArray(vars), 'vars must be present');
  for (const flag of STAGING_RELEASE_FLAGS)
    check(vars?.[flag] === 'false', `${flag} must remain the literal string "false"`);
  for (const key of UNCONFIGURED)
    check(vars?.[key] === '', `${key} must remain unset in the public staging template`);
  for (const secret of ['TURNSTILE_SECRET', 'RATE_LIMIT_SALT'])
    check(!Object.hasOwn(vars ?? {}, secret), `${secret} must not appear in plain-text vars`);
  return errors;
}
