import test from "node:test";
import assert from "node:assert/strict";
import {handle5CAdmin} from "./commerce-stage5c.mjs";

const root="https://aquaform.test/api/commerce/admin/commissions";
const actor={email:"finance@example.invalid",finance:true,manufacturer:false};
const maker={email:"maker@example.invalid",finance:false,manufacturer:true};
const envWith=db=>({DB:db,BUSINESS_APPROVED:"true",ENABLE_COMMISSION_OPERATIONS:"true"});
const deps={parseJSON:async r=>r.json(),sameOrigin:r=>r.headers.get("origin")===new URL(r.url).origin};
const post=(route,payload)=>new Request(root+route,{method:"POST",headers:{
  "content-type":"application/json",origin:"https://aquaform.test"
},body:JSON.stringify(payload)});
function fakeD1(responder){
 const seen=[],batched=[];
 const db={
  prepare(sql){
   const call={sql,args:[]};seen.push(call);
   const statement={
    bind(...args){call.args=args;return statement},
    async first(){return responder("first",call)},
    async all(){return {results:responder("all",call)??[]}},
    async run(){return responder("run",call)??{meta:{changes:1}}}
   };
   return statement;
  },
  async batch(items){
   batched.push(items.length);
   return Array.from({length:items.length},()=>({meta:{changes:1}}));
  }
 };
 return {db,seen,batched};
}
const receiptEvent={event_id:"11111111-2222-3333-4444-555555555555",ticket:"AQ-123456789ABC",
 agreement_reference:"AQ-CONTRACT-2026",kind:"receipt",amount_minor:10000,status:"pending",
 entered_by:actor.email,original_event:null};
const agreement={reference:"AQ-CONTRACT-2026",status:"active",rate_bps:1250,
 effective_from:"2026-10-01",effective_to:null};
test("finance can record a signed-term draft but cannot activate it alone",async()=>{
 const {db,seen}=fakeD1(()=>null);
 const contract={reference:"AQ-CONTRACT-2026",partner:"Illustrative Supplier",ownerEvidence:"Signed counterpart contract copy",
  rateBps:1250,basis:"gross_verified_receipts",effectiveFrom:"2026-10-01",effectiveTo:""};
 const result=await handle5CAdmin(post("/agreements",contract),envWith(db),actor,deps);
 assert.equal(result.status,201);
 assert.equal((await result.json()).status,"draft");
 assert.ok(seen.some(x=>x.sql.startsWith("INSERT INTO commission_agreements")));
 assert.equal((await handle5CAdmin(post("/agreements/AQ-CONTRACT-2026/activate",{}),envWith(db),actor,deps)).status,403);
});
test("manufacturer confirms verified receipt into a single immutable ledger line",async()=>{
 const {db,seen,batched}=fakeD1((mode,call)=>{
   if(mode==="first"&&call.sql.includes("FROM verified_payment_events WHERE event_id"))return receiptEvent;
   if(mode==="first"&&call.sql.includes("FROM commission_agreements WHERE reference"))return agreement;
   return null;
 });
 const response=await handle5CAdmin(post("/events/"+receiptEvent.event_id+"/verify",{
   manufacturerEvidence:"Bank confirmed cash record 009",confirmBankRecord:true
 }),envWith(db),maker,deps);
 assert.equal(response.status,200);
 assert.equal((await response.json()).commissionMinor,1250);
 assert.deepEqual(batched,[3]);
 assert.ok(seen.some(x=>x.sql.includes("NOT EXISTS (SELECT 1 FROM commission_ledger WHERE event_id=?)")));
});
test("verified split refund uses receipt optimistic revision and correct delta",async()=>{
 const refund={...receiptEvent,event_id:"22222222-3333-4444-5555-666666666666",
  kind:"refund",amount_minor:75,original_event:receiptEvent.event_id};
 const {db,seen,batched}=fakeD1((mode,call)=>{
   if(mode!=="first")return null;
   if(call.sql.includes("SELECT * FROM verified_payment_events WHERE event_id"))return refund;
   if(call.sql.includes("SELECT * FROM commission_agreements WHERE reference"))
     return {...agreement,rate_bps:50};
   if(call.sql.includes("SELECT status,amount_minor,refund_version"))
     return {status:"verified",amount_minor:150,refund_version:1};
   if(call.sql.includes("COALESCE(SUM(r.amount_minor)"))
     return {amount:75};
   return null;
 });
 const result=await handle5CAdmin(post("/events/"+refund.event_id+"/verify",{
    manufacturerEvidence:"Bank verified refund receipt 442",confirmBankRecord:true
 }),envWith(db),maker,deps);
 assert.equal(result.status,200);
 assert.equal((await result.json()).commissionMinor,-1);
 assert.deepEqual(batched,[4]);
 assert.ok(seen.some(x=>x.sql.includes("refund_version=refund_version+1")));
});
test("payout above verified ledger balance is refused without a write",async()=>{
 const {db,seen}=fakeD1((mode,call)=>{
   if(mode!=="first")return null;
   if(call.sql.includes("FROM commission_ledger"))return {n:800};
   if(call.sql.includes("FROM commission_payouts"))return {n:0};
   return null;
 });
 const result=await handle5CAdmin(post("/payouts",{
   reference:"BANK-TRANSFER-001",proof:"External cash transfer evidence 456",amountMinor:900
 }),envWith(db),actor,deps);
 assert.equal(result.status,422);
 assert.ok(!seen.some(x=>x.sql.startsWith("INSERT INTO commission_payouts")));
});
