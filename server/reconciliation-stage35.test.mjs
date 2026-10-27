import test from "node:test";
import assert from "node:assert/strict";
import {reconciliationSnapshot,verifiedLedgerMismatchCount} from "./reconciliation-stage35.mjs";

test("stage35 labels accounting evidence, not actual bank settlement",()=>{
 const view=reconciliationSnapshot({
   earnedMinor:27000,paidMinor:12000,reservedMinor:3000,
   pendingEvidenceCount:0,unmatchedLedgerCount:0,pendingPayoutCount:0
 });
 assert.equal(view.currency,"GHS");
 assert.equal(view.availableMinor,12000);
 assert.equal(view.internallyReconciled,true);
 assert.equal(view.externalBankSettlementConfirmed,false);
 assert.equal(view.taxTreatmentApproved,false);
 assert.equal(view.automaticPaymentEnabled,false);
 assert.equal(Object.hasOwn(view,"bankAccount"),false);
});
test("pending refunds, ledger mismatches and cash deficits block reconciliation",()=>{
 const view=reconciliationSnapshot({
   earnedMinor:10000,paidMinor:15000,reservedMinor:1000,
   pendingEvidenceCount:2,unmatchedLedgerCount:1,pendingPayoutCount:1
 });
 assert.equal(view.availableMinor,0);
 assert.equal(view.deficitMinor,5000);
 assert.equal(view.internallyReconciled,false);
 assert.deepEqual(view.blockers,[
   "payment-evidence-awaiting-review","ledger-evidence-mismatch",
   "payout-evidence-awaiting-countersign","commission-recovery-deficit"
 ]);
 assert.equal(verifiedLedgerMismatchCount(2,3),5);
});
test("cannot reconcile invalid, negative or fractional money",()=>{
 const base={earnedMinor:0,paidMinor:0,reservedMinor:0,
   pendingEvidenceCount:0,unmatchedLedgerCount:0,pendingPayoutCount:0};
 for(const broken of [
   {...base,earnedMinor:-1},{...base,paidMinor:1.5},
   {...base,reservedMinor:Infinity},{...base,pendingEvidenceCount:NaN}
 ])assert.throws(()=>reconciliationSnapshot(broken),/Invalid/);
 assert.throws(()=>verifiedLedgerMismatchCount(-1,0));
});
