/**
 * Stage 35: deliberately separate internal bookkeeping consistency from
 * actual external bank settlement. No contract rate, tax or payout is invented.
 */
const integer=x=>Number.isSafeInteger(x)&&x>=0;
export function reconciliationSnapshot({earnedMinor,paidMinor,reservedMinor,
    pendingEvidenceCount,unmatchedLedgerCount,pendingPayoutCount}){
  if(![earnedMinor,paidMinor,reservedMinor,pendingEvidenceCount,
        unmatchedLedgerCount,pendingPayoutCount].every(integer))
    throw Error("Invalid documented reconciliation input");
  const balanceMinor=earnedMinor-paidMinor;
  const availableMinor=Math.max(0,balanceMinor-reservedMinor);
  const deficitMinor=Math.max(0,-balanceMinor);
  const blockers=[];
  if(pendingEvidenceCount>0)blockers.push("payment-evidence-awaiting-review");
  if(unmatchedLedgerCount>0)blockers.push("ledger-evidence-mismatch");
  if(pendingPayoutCount>0)blockers.push("payout-evidence-awaiting-countersign");
  if(deficitMinor>0)blockers.push("commission-recovery-deficit");
  return {
    currency:"GHS",earnedMinor,paidMinor,reservedMinor,
    balanceMinor,availableMinor,deficitMinor,pendingEvidenceCount,
    unmatchedLedgerCount,pendingPayoutCount,
    internallyReconciled:blockers.length===0,
    blockers,
    externalBankSettlementConfirmed:false,
    taxTreatmentApproved:false,
    automaticPaymentEnabled:false,
    notice:"Internal documentary reconciliation only; a verified bank statement, signed contract and independent accounting review are still required."
  };
}
/** A mismatch is never silently treated as a completed reconciliation. */
export function verifiedLedgerMismatchCount(verifiedWithoutLedger,ledgerWithoutVerified){
  if(!integer(verifiedWithoutLedger)||!integer(ledgerWithoutVerified))
    throw Error("Invalid reconciliation counts");
  return verifiedWithoutLedger+ledgerWithoutVerified;
}
