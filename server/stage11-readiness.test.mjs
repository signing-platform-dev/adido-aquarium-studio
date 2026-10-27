import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {handle5BAdmin} from "./commerce-stage5b.mjs";
import {STAFF_HTML_V11} from "./staff-page-stage11.mjs";
import {privateReadiness,staffWritesApproved} from "./commerce-worker.mjs";

const origin="https://aquaform-stage11.invalid";
const staff={email:"example@staff.invalid",staff:true,finance:false,manufacturer:false};
const maker={email:"example@maker.invalid",staff:false,finance:false,manufacturer:true};
const request=(path,method="POST")=>new Request(origin+path,{method,headers:{origin}});
const deps={sameOrigin:()=>true,parseJSON:()=>({})};

test("private readiness exposes release switches, never secrets or contact records",()=>{
  const env={BUSINESS_APPROVED:"false",ENABLE_OPERATIONS_WRITES:"false",
    ENABLE_COMMISSION_OPERATIONS:"false",ACCESS_AUD:"very-private-audience",
    ACCESS_TEAM_DOMAIN:"private.cloudflareaccess.com",TURNSTILE_SECRET:"secret",
    STAFF_EMAILS:"staff@example.invalid"};
  const r=privateReadiness(env);
  assert.equal(r.status,"locked");
  assert.equal(r.capabilities.staffWrites,false);
  assert.equal(r.capabilities.commissionWrites,false);
  assert.deepEqual(Object.values(r.capabilities).filter(Boolean),[]);
  for(const forbidden of ["secret","very-private-audience","staff@example.invalid","private.cloudflareaccess.com"])
    assert.equal(JSON.stringify(r).includes(forbidden),false);
});
test("two independent approvals are necessary for core and manufacturer edits",()=>{
  for(const [approved,operations,expected] of [
    ["false","false",false],["true","false",false],["false","true",false],["true","true",true]])
    assert.equal(staffWritesApproved({BUSINESS_APPROVED:approved,ENABLE_OPERATIONS_WRITES:operations}),expected);
});
test("Stage 5B all protected POST routes stay locked before database access",async()=>{
  const db={prepare(){throw Error("No DB access for locked POST");}};
  const routes=[
    ["/api/commerce/admin/catalogue",maker],
    ["/api/commerce/admin/catalogue/AQ-TEST-001/approve",maker],
    ["/api/commerce/admin/requests/AQ-123456789ABC/issue",staff],
    ["/api/commerce/admin/requests/AQ-123456789ABC/milestones",staff]
  ];
  for(const [path,user] of routes) {
    const res=await handle5BAdmin(request(path),{DB:db,
      BUSINESS_APPROVED:"false",ENABLE_OPERATIONS_WRITES:"false"},user,deps);
    assert.equal(res.status,503,path);
  }
});
test("Stage 5B read-only catalogue remains available to staff despite locked writes",async()=>{
  const fake={prepare(sql){assert.match(sql,/^SELECT sku,name/);
    return {all:async()=>({results:[]})}}};
  const r=await handle5BAdmin(request("/api/commerce/admin/catalogue","GET"),
    {DB:fake,BUSINESS_APPROVED:"false",ENABLE_OPERATIONS_WRITES:"false"},staff,deps);
  assert.equal(r.status,200);
  assert.deepEqual((await r.json()).products,[]);
});
test("Stage 11 UI renders live readiness and all staff mutation forms fail-closed visually",()=>{
  assert.match(STAFF_HTML_V11,/id="stage11-readiness"/);
  assert.match(STAFF_HTML_V11,/af-staff-locked af-finance-locked/);
  for(const form of ["statusForm","quoteForm","approvalForm","bCatalogForm",
     "bApprovalForm","bIssueForm","bMilestoneForm","dTaskForm","dDraftForm",
     "cAgreementForm","cPayoutForm"])
    assert.match(STAFF_HTML_V11,new RegExp("#"+form+"\\b"));
  const script=STAFF_HTML_V11.split("<script>")[1]?.split("</script>")[0];
  assert.ok(script,"Staff script present");
  assert.doesNotThrow(()=>new Function(script));
  assert.doesNotMatch(STAFF_HTML_V11,/<script[^>]+src=/i);
});
