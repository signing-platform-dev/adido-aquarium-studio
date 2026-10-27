import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectLockedStaging, parseStagingJsonc, STAGING_RELEASE_FLAGS} from './staging-lock.mjs';

const raw = readFileSync(new URL('./wrangler.staging.example.jsonc', import.meta.url), 'utf8');
const baseline = parseStagingJsonc(raw);
const mutate = callback => { const config = structuredClone(baseline); callback(config); return inspectLockedStaging(config); };

test('locked Cloudflare commerce staging template fails no safety checks', () => {
  assert.deepEqual(inspectLockedStaging(baseline), []);
});
test('every commercial activation flag is rejected independently', () => {
  for (const flag of STAGING_RELEASE_FLAGS) {
    assert.ok(mutate(x => { x.vars[flag] = 'true'; }).some(x => x.includes(flag)), flag);
    assert.ok(mutate(x => { delete x.vars[flag]; }).some(x => x.includes(flag)), flag);
  }
});
test('a workers.dev URL, preview URL or new public route is rejected', () => {
  assert.ok(mutate(x => { x.workers_dev = true; }).some(x => x.includes('workers_dev')));
  assert.ok(mutate(x => { x.preview_urls = true; }).some(x => x.includes('preview_urls')));
  assert.ok(mutate(x => { x.routes = [{pattern:'*'}]; }).some(x => x.includes('routes')));
});
test('publishing identities or private secrets in the example is rejected', () => {
  assert.ok(mutate(x => { x.vars.STAFF_EMAILS = 'someone@example.com'; }).some(x => x.includes('STAFF_EMAILS')));
  assert.ok(mutate(x => { x.vars.TURNSTILE_SECRET = 'not-a-real-key'; }).some(x => x.includes('TURNSTILE_SECRET')));
  assert.ok(mutate(x => { x.vars.ACCESS_AUD = 'sample-aud'; }).some(x => x.includes('ACCESS_AUD')));
});
test('a missing D1 binding, wrong name or invalid JSONC is rejected', () => {
  assert.ok(mutate(x => { x.d1_databases = []; }).some(x => x.includes('D1')));
  assert.ok(mutate(x => { x.name = 'aquaform-commerce-public'; }).some(x => x.includes('name')));
  assert.throws(() => parseStagingJsonc('{broken'), SyntaxError);
  assert.equal(parseStagingJsonc('// comment\n{"origin":"https://example.com"}').origin,'https://example.com');
});
