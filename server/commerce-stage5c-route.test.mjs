import test from "node:test";
import assert from "node:assert/strict";
import {handle5CAdmin} from "./commerce-stage5c.mjs";
import {STAFF_HTML_V5C} from "./staff-page-stage5c.mjs";
const origin="https://aquaform.local";
const submit=(path,body,requestedOrigin=origin)=>new Request(origin+path,{
  method:"POST",headers:{"content-type":"application/json",origin:requestedOrigin},body:JSON.stringify(body)
});
const get=path=>new Request(origin+path);
const deps={sameOrigin:r=>r.headers.get("origin")===new URL(r.url).origin,
  parseJSON:r=>r.json()};
const base="/api/commerce/admin/commissions";
const finance={email:"finance@example.invalid",finance:true,manufacturer:false,staff:false};
const manufacturer={email:"maker@example.invalid",finance:false,manufacturer:true,staff:false};
const staff={email:"staff@example.invalid",finance:false,manufacturer:false,staff:true};
const db={prepare(){throw Error("Database must never be reached by unauthorised operations")}};
const env={DB:db,ENABLE_COMMISSION_OPERATIONS:"true",BUSINESS_APPROVED:"true"};
test("no commission features exposed without a finance or manufacturer identity",async()=>{
  assert.equal((await handle5CAdmin(get(base+"/agreements"),env,null,deps)).status,401);
  assert.equal((await handle5CAdmin(get(base+"/agreements"),env,staff,deps)).status,403);
  assert.equal((await handle5CAdmin(submit(base+"/payouts",{}),env,staff,deps)).status,403);
});
test("financial writes require separate signed-off flags, even for valid roles",async()=>{
  const q=submit(base+"/agreements",{});
  assert.equal((await handle5CAdmin(q,{...env,BUSINESS_APPROVED:"false"},finance,deps)).status,503);
  assert.equal((await handle5CAdmin(q,{...env,ENABLE_COMMISSION_OPERATIONS:"false"},finance,deps)).status,503);
  assert.equal((await handle5CAdmin(submit(base+"/agreements",{},"https://other.example"),env,finance,deps)).status,403);
});
test("role separation blocks manufacturer-created contracts and finance verifications",async()=>{
  assert.equal((await handle5CAdmin(submit(base+"/agreements",{}),env,manufacturer,deps)).status,403);
  assert.equal((await handle5CAdmin(submit(base+"/events/11111111-2222-3333-4444-555555555555/verify",{}),env,finance,deps)).status,403);
  assert.equal((await handle5CAdmin(submit(base+"/payouts/11111111-2222-3333-4444-555555555555/confirm",{}),env,finance,deps)).status,403);
});
test("finance dashboard is protected and browser script syntax remains valid",()=>{
  assert.match(STAFF_HTML_V5C,/id="stage5c"/);
  assert.match(STAFF_HTML_V5C,/id="cAgreementForm"/);
  assert.match(STAFF_HTML_V5C,/id="cEventForm"/);
  assert.match(STAFF_HTML_V5C,/id="cPayoutForm"/);
  const script=STAFF_HTML_V5C.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);assert.doesNotThrow(()=>new Function(script));
});
