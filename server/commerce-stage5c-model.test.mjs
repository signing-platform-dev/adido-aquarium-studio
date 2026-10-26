import test from "node:test";
import assert from "node:assert/strict";
import {
  validateAgreement,validDay,validateManufacturerAgreement,validatePaymentProof,
  verifyPaymentEvidence,calcCommission,ledgerDelta,refundCommissionDelta,ledgerPosition,
  contractActiveAt,validatePayout
} from "./commerce-stage5c-model.mjs";

const signed={reference:"AQ-AGREEMENT-2026",partner:"Illustrative Manufacturer",
  ownerEvidence:"Signed owner copy reference OWN-2026",basis:"gross_verified_receipts",
  rateBps:1250,effectiveFrom:"2026-10-01",effectiveTo:"2027-12-31"};
test("no default or invented commission percentage; signed terms required",()=>{
  assert.deepEqual(validateAgreement(signed),signed);
  assert.throws(()=>validateAgreement({...signed,rateBps:undefined}),/documented rate/);
  assert.throws(()=>validateAgreement({...signed,rateBps:0}),/documented rate/);
  assert.throws(()=>validateAgreement({...signed,rateBps:10001}),/documented rate/);
  assert.throws(()=>validateAgreement({...signed,basis:"net_profit"}),/gross verified receipts/);
  assert.throws(()=>validateAgreement({...signed,ownerEvidence:""}),/evidence/);
  assert.equal(validDay("2027-02-30"),false);
  assert.equal(validDay("2028-02-29"),true);
  assert.throws(()=>validateAgreement({...signed,effectiveTo:"2026-09-30"}),/effective period/);
});
test("manufacturer approval is documented separately from financial drafting",()=>{
  assert.deepEqual(validateManufacturerAgreement({
    manufacturerEvidence:"Manufacturer approved contract version A",confirmSignedTerms:true
  }),{manufacturerEvidence:"Manufacturer approved contract version A"});
  assert.throws(()=>validateManufacturerAgreement({
    manufacturerEvidence:"Manufacturer approved contract version A",confirmSignedTerms:false
  }),/approval/);
});
test("exact pesewa arithmetic, half-up rounding and signed clawback",()=>{
  assert.equal(calcCommission(10000,1250),1250);
  assert.equal(calcCommission(101,1000),10);
  assert.equal(calcCommission(105,1000),11);
  assert.equal(calcCommission(9999,9999),9998);
  assert.equal(ledgerDelta({kind:"receipt",amountMinor:80000},500),4000);
  assert.equal(ledgerDelta({kind:"refund",amountMinor:80000},500),-4000);
  assert.throws(()=>calcCommission(-100,500),/Invalid/);
  assert.throws(()=>calcCommission(10000,0),/Invalid/);
});
test("contract periods and retirement do not masquerade as active",()=>{
  const active={status:"active",effective_from:"2026-10-01",effective_to:"2026-10-31"};
  assert.equal(contractActiveAt(active,"2026-10-26"),true);
  assert.equal(contractActiveAt(active,"2026-11-01"),false);
  assert.equal(contractActiveAt({...active,status:"retired"},"2026-10-26"),false);
});
test("receipt records demand unique outside proof and refunds link to original",()=>{
  const input={ticket:"AQ-ABCDEF123456",kind:"receipt",reference:"BANK-REF-12345",
    proof:"Bank transaction report 2026",amountMinor:122500};
  assert.deepEqual(validatePaymentProof(input),{...input,originalEvent:null});
  assert.throws(()=>validatePaymentProof({...input,kind:"refund"}),/original/);
  assert.deepEqual(validatePaymentProof({...input,kind:"refund",originalEvent:"11111111-2222-4333-8444-555555555555"}).kind,"refund");
  assert.throws(()=>validatePaymentProof({...input,amountMinor:0}),/Valid ticket/);
  assert.throws(()=>validatePaymentProof({...input,originalEvent:"foo"}),/cannot be attached/);
});
test("external payouts need proof and a positive minor-unit amount",()=>{
  assert.deepEqual(validatePayout({reference:"BANK-OUT-456",proof:"External transfer slip ref-56",amountMinor:9000}),
    {reference:"BANK-OUT-456",proof:"External transfer slip ref-56",amountMinor:9000});
  assert.throws(()=>validatePayout({reference:"BANK-OUT-456",proof:"",amountMinor:9000}),/payment proof/);
  assert.throws(()=>verifyPaymentEvidence({manufacturerEvidence:"Recorded bank reference",confirmBankRecord:false}),/verification/);
});
test("reconciliation shows pending balance and a post-refund deficit rather than hiding it",()=>{
  const position=ledgerPosition(
    [{commission_minor:15000},{commission_minor:-11000}],[{amount_minor:9000}]);
  assert.deepEqual(position,{earnedMinor:4000,paidMinor:9000,balanceMinor:-5000,deficitMinor:5000});
  assert.throws(()=>ledgerPosition([{commission_minor:1.5}],[]),/Invalid commission/);
});

test("split refunds reverse the whole original commission without rounded leakage",()=>{
  const original=calcCommission(150,50); // 0.75 pesewa rounded to 1
  const first=refundCommissionDelta(0,75,150,50);
  const second=refundCommissionDelta(75,75,150,50);
  assert.equal(original,1);
  assert.equal(first+second,-original);
  assert.equal(refundCommissionDelta(0,1000,1000,1000),-100);
  assert.throws(()=>refundCommissionDelta(800,300,1000,1000),/exceeds/);
});

test("real crypto.randomUUID() receipt IDs can be referenced for refunds",()=>{
 const uuid=crypto.randomUUID();
 const input={ticket:"AQ-AABBCCDDEEFF",kind:"refund",reference:"BANK-REFUND-556",
   proof:"Synthetic bank reversal document",amountMinor:125,originalEvent:uuid};
 assert.equal(validatePaymentProof(input).originalEvent,uuid);
});
