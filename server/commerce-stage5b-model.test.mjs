import test from "node:test";
import assert from "node:assert/strict";
import {
  validateCatalogueDraft,validateCatalogueApproval,validateDispatch,
  validateCustomerDecision,validateMilestone,publicQuotePayload
} from "./commerce-stage5b-model.mjs";

test("catalogue requires clear manufacturer-reviewed specifications",()=>{
 const p=validateCatalogueDraft({sku:"AQ-CONCEPT-001",name:"Long cabinet concept",
  family:"statement",specification:"Custom dimensions subject to on-site survey"});
 assert.equal(p.family,"statement");
 assert.throws(()=>validateCatalogueDraft({...p,family:"fictional"}));
 assert.throws(()=>validateCatalogueApproval({evidence:"fake",confirmManufacturing:true}));
 assert.equal(validateCatalogueApproval({evidence:"Signed drawing reference ABC",confirmManufacturing:true}).evidence.length>8,true);
});
test("quote issue and customer decision require explicit evidence",()=>{
 assert.equal(validateDispatch({channel:"email",reference:"Email record 001"}).channel,"email");
 assert.throws(()=>validateDispatch({channel:"email",reference:""}));
 assert.equal(validateCustomerDecision({decision:"accept",quoteHash:"a".repeat(64),acknowledged:true}).decision,"accept");
 assert.throws(()=>validateCustomerDecision({decision:"accept",quoteHash:"no",acknowledged:true}));
});
test("production milestones must follow sequence",()=>{
 assert.equal(validateMilestone({stage:"materials_reviewed",evidence:"Signed material check"},null).stage,"materials_reviewed");
 assert.throws(()=>validateMilestone({stage:"handover_recorded",evidence:"Undocumented handover"},null));
});
test("public quote strips internal fields",()=>{
 const p=publicQuotePayload(JSON.stringify({currency:"GHS",items:[],totalMinor:18000,
   email:"private@example.invalid",internalNotes:"private notes",validUntil:"2028-01-01"}));
 assert.equal(p.currency,"GHS");assert.equal(p.totalMinor,18000);
 assert.equal(Object.hasOwn(p,"email"),false);assert.equal(Object.hasOwn(p,"internalNotes"),false);
});
