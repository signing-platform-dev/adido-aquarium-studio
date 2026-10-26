import test from "node:test";
import assert from "node:assert/strict";
import {STAFF_HTML_V5B} from "./staff-page-stage5b.mjs";

test("private operations desk contains catalogue and quote delivery controls",()=>{
  assert.match(STAFF_HTML_V5B,/id="bCatalogForm"/);
  assert.match(STAFF_HTML_V5B,/id="bApprovalForm"/);
  assert.match(STAFF_HTML_V5B,/id="bIssueForm"/);
  assert.match(STAFF_HTML_V5B,/id="bMilestoneForm"/);
  assert.match(STAFF_HTML_V5B,/No automatic manufacturer notifications/);
});
test("staff dashboard merged inline JavaScript is syntactically valid",()=>{
  const script=STAFF_HTML_V5B.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  assert.doesNotThrow(()=>new Function(script));
});
