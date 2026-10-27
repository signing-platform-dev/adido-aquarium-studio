import test from "node:test";
import assert from "node:assert/strict";
import {calendarExpiry,quoteDecisionWindow,distinctQuoteApprover} from "./quote-lifecycle-stage33.mjs";
const now=Date.UTC(2026,9,27,12,0,0);
const state={status:"quoted",quoteStatus:"approved",delivered:true,alreadyDecided:false,validUntil:"2026-10-27",nowMs:now};
test("stage33 date parser forbids overflow and honours inclusive UTC expiry date",()=>{
 const edge=calendarExpiry("2026-10-27",now);
 assert.equal(edge.expired,false);
 assert.equal(edge.endTimeUtc,"2026-10-27T23:59:59.999Z");
 assert.equal(calendarExpiry("2026-10-27",Date.UTC(2026,9,28)).expired,true);
 for(const bad of ["2026-02-30","2026-13-01","2026-00-10","2026-1-1",null])
   assert.equal(calendarExpiry(bad,now),null);
});
test("stage33 issued quote only allows a deliberate nonbinding review response",()=>{
 const w=quoteDecisionWindow(state);
 assert.equal(w.canAccept,true);assert.equal(w.canDecline,true);
 assert.equal(w.paymentAvailable,false);assert.equal(w.bindingOnlineOrder,false);
 assert.equal(w.needsHumanVerification,true);
});
test("stage33 expired quote allows decline but not acceptance review",()=>{
 const w=quoteDecisionWindow({...state,validUntil:"2026-10-26"});
 assert.equal(w.canAccept,false);assert.equal(w.canDecline,true);
 assert.equal(w.reason,"expired");
});
test("stage33 unissued, unapproved, already decided and late-stage quotes are closed",()=>{
 for(const w of [
   quoteDecisionWindow({...state,delivered:false}),
   quoteDecisionWindow({...state,quoteStatus:"draft"}),
   quoteDecisionWindow({...state,alreadyDecided:true}),
   quoteDecisionWindow({...state,status:"accepted"}),
   quoteDecisionWindow({...state,validUntil:"2026-02-30"})
 ]){assert.equal(w.canAccept,false);assert.equal(w.canRespond,false);}
});
test("stage33 different authenticated maker and issuer required",()=>{
 assert.equal(distinctQuoteApprover("MAKER@example.test","staff@example.test"),true);
 assert.equal(distinctQuoteApprover("MAKER@example.test","maker@EXAMPLE.test"),false);
 assert.equal(distinctQuoteApprover(null,"staff@example.test"),false);
 assert.equal(distinctQuoteApprover("","staff@example.test"),false);
});
