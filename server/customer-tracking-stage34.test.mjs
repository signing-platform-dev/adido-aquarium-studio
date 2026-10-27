import test from "node:test";
import assert from "node:assert/strict";
import {
  customerTrackingSummary,manualDispatchStillCurrent,DELIVERY_STAGES
} from "./customer-tracking-stage34.mjs";

const row={
  ticket:"AQ-FAKE00000001",status:"reviewing",quote_status:"approved",
  updated_at:"2026-10-27T08:00:00.000Z",revision:3,
  token_hash:"private",email:"secret@example.invalid",phone:"0000000000",
  address:"private address",financeMinor:50000
};
test("unissued maker-approved quotation is NOT marked ready to customer",()=>{
  const result=customerTrackingSummary(row,null,false);
  assert.equal(result.quoteReady,false);
  assert.equal(result.paymentAvailable,false);
  assert.equal(JSON.stringify(result).includes("secret@example.invalid"),false);
  assert.equal(Object.hasOwn(result,"token_hash"),false);
});
test("records stage names only after staff-acknowledged acceptance",()=>{
  const stage={stage:"fabrication_started",evidence:"private supplier reference",
    recorded_by:"private maker",recorded_at:"2026-10-27T08:00:00.000Z"};
  assert.equal(customerTrackingSummary(row,stage,true).lastRecordedMilestone,undefined);
  const approved=customerTrackingSummary({...row,status:"in_production"},stage,true);
  assert.equal(approved.lastRecordedMilestone,"fabrication_started");
  assert.equal(approved.milestoneVerifiedForCustomer,false);
  assert.equal(Object.hasOwn(approved,"evidence"),false);
  assert.equal(JSON.stringify(approved).includes("private maker"),false);
  assert.equal(DELIVERY_STAGES.includes(stage.stage),true);
  assert.equal(customerTrackingSummary({...row,status:"closed"},stage,true).quoteReady,false);
  assert.equal(customerTrackingSummary({...row,status:"fabricated_status"},stage,true),null);
});
test("manual channel confirmation is invalidated after status/revision changes",()=>{
  const draft={status:"draft",source_revision:3};
  const supported=["reviewing","quoted"];
  assert.equal(manualDispatchStillCurrent(draft,row,supported),true);
  assert.equal(manualDispatchStillCurrent(draft,{...row,revision:4},supported),false);
  assert.equal(manualDispatchStillCurrent(draft,{...row,status:"closed"},supported),false);
  assert.equal(manualDispatchStillCurrent({...draft,status:"cancelled"},row,supported),false);
  assert.equal(manualDispatchStillCurrent(draft,row,undefined),false);
});
