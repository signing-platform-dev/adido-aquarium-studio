import test from "node:test";
import assert from "node:assert/strict";
import {STAFF_HTML_V13} from "./staff-page-stage13.mjs";

test("Stage 13 keeps the complete prior secured dashboard and readiness controls",()=>{
  for(const token of ['stage11-readiness','af-staff-locked','af-finance-locked',
    'id="stage5b"','id="stage5d"','id="stage13-enquiries"'])
    assert.ok(STAFF_HTML_V13.includes(token),token);
  assert.match(STAFF_HTML_V13,/id="stage13-navigation"/);
  assert.match(STAFF_HTML_V13,/aria-label="Private dashboard sections"/);
});
test("Stage 13 is phone-sized, touch-accessible, visible-focus, and reduce-motion friendly",()=>{
  assert.match(STAFF_HTML_V13,/@media\(max-width:760px\)/);
  assert.match(STAFF_HTML_V13,/@media\(max-width:340px\)/);
  assert.match(STAFF_HTML_V13,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(STAFF_HTML_V13, /min-height:44px/);
  assert.match(STAFF_HTML_V13, /font-size:16px/);
  assert.match(STAFF_HTML_V13, /:focus-visible/);
  assert.match(STAFF_HTML_V13, /grid-template-columns:minmax\(0,1fr\)/);
});
test("Stage 13 preserves a parseable single inline script without remote JS",()=>{
  const scripts=STAFF_HTML_V13.match(/<script>/g)||[];
  assert.equal(scripts.length,1);
  const body=STAFF_HTML_V13.split("<script>")[1]?.split("</script>")[0];
  assert.ok(body);
  assert.doesNotThrow(()=>new Function(body));
  assert.doesNotMatch(STAFF_HTML_V13,/<script[^>]+src=/i);
});
