/** AQUAFORM Stage 5C: contract-defined commission arithmetic, never an invented rate.
 * Currency amounts are integer Ghana pesewas. Bps => rate of 1 basis point = 0.01%.
 */
export const AGREEMENT_BASIS="gross_verified_receipts";
export const PAYMENT_KINDS=Object.freeze(["receipt","refund"]);
const id=x=>typeof x==="string"&&/^[A-Z0-9][A-Z0-9-]{3,55}$/.test(x);
const text=(x,max)=>typeof x==="string"?x.trim().slice(0,max):"";
const minor=x=>Number.isSafeInteger(x)&&x>0&&x<=100_000_000;
export function validateAgreement(x){
 if(!x||!id(x.reference))throw Error("Unique written agreement reference required");
 const partner=text(x.partner,120),ownerEvidence=text(x.ownerEvidence,200);
 if(partner.length<3||ownerEvidence.length<8)
   throw Error("Name the partner and provide signed owner-side agreement evidence");
 if(x.basis!==AGREEMENT_BASIS)throw Error("Only explicitly contracted gross verified receipts are supported");
 if(!Number.isInteger(x.rateBps)||x.rateBps<1||x.rateBps>10000)
   throw Error("A documented rate of 1–10000 basis points is required");
 const from=text(x.effectiveFrom,10),to=text(x.effectiveTo,10);
 if(!validDay(from)||(to!==""&&(!validDay(to)||to<from)))
   throw Error("A valid written agreement effective period is required");
 return {reference:x.reference,partner,ownerEvidence,basis:x.basis,
   rateBps:x.rateBps,effectiveFrom:from,effectiveTo:to};
}
export function validDay(x){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
 const time=Date.parse(x+"T00:00:00.000Z");
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===x;
}
export function validateManufacturerAgreement(x){
 const evidence=text(x.manufacturerEvidence,200);
 if(evidence.length<8||x.confirmSignedTerms!==true)
   throw Error("Recorded manufacturer approval of the same signed contract is required");
 return {manufacturerEvidence:evidence};
}
export function validatePaymentProof(x){
 const reference=text(x.reference,120),proof=text(x.proof,240);
 if(!id(x.ticket)||reference.length<8||proof.length<8||
   !PAYMENT_KINDS.includes(x.kind)||!minor(x.amountMinor))
   throw Error("Valid ticket, evidence reference, event kind and positive GHS amount required");
 // Receipt IDs are crypto.randomUUID() (lowercase hex), not uppercase catalogue references.
 if(x.kind==="refund"&&!(typeof x.originalEvent==="string"&&
   /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x.originalEvent)))
   throw Error("Refund must reference its original UUID receipt event");
 if(x.kind==="receipt"&&x.originalEvent!=null&&x.originalEvent!=="")
   throw Error("Ordinary receipts cannot be attached to another event");
 return {ticket:x.ticket,reference,proof,kind:x.kind,
   amountMinor:x.amountMinor,originalEvent:x.kind==="refund"?x.originalEvent:null};
}
export function verifyPaymentEvidence(x){
 const ref=text(x.manufacturerEvidence,240);
 if(ref.length<8||x.confirmBankRecord!==true)
   throw Error("Independent manufacturer cash movement verification is required");
 return {manufacturerEvidence:ref};
}
export function calcCommission(amountMinor,rateBps){
 if(!minor(amountMinor)||!Number.isInteger(rateBps)||rateBps<1||rateBps>10000)
   throw Error("Invalid positive amount or agreed commission rate");
 // Integer rounding to the nearest pesewa, half up; amount/rate bounds avoid float precision loss.
 return Math.floor((amountMinor*rateBps+5000)/10000);
}
export function ledgerDelta(event,rateBps){
 const absolute=calcCommission(event.amountMinor,rateBps);
 return event.kind==="refund"?-absolute:absolute;
}
/** Delta-of-cumulative rounding makes split refunds reverse precisely the
 * original per-receipt commission, including one-pesewa edge cases.
 */
export function refundCommissionDelta(previousRefundedMinor,nextRefundMinor,originalReceiptMinor,rateBps){
 if(!Number.isSafeInteger(previousRefundedMinor)||previousRefundedMinor<0||
    !minor(nextRefundMinor)||!minor(originalReceiptMinor)||
    previousRefundedMinor+nextRefundMinor>originalReceiptMinor)
   throw Error("Refund evidence exceeds original verified receipt");
 const previous=previousRefundedMinor===0?0:calcCommission(previousRefundedMinor,rateBps);
 const combined=calcCommission(previousRefundedMinor+nextRefundMinor,rateBps);
 return -(combined-previous);
}
export function validatePayout(x){
 const reference=text(x.reference,120),proof=text(x.proof,240);
 if(reference.length<8||proof.length<8||!minor(x.amountMinor))
   throw Error("Payout needs external payment proof and a positive GHS amount");
 return {reference,proof,amountMinor:x.amountMinor};
}
export function ledgerPosition(ledger,payouts){
 if(!Array.isArray(ledger)||!Array.isArray(payouts))
   throw Error("Missing reconciliation records");
 const earned=ledger.reduce((sum,x)=>{
   if(!Number.isSafeInteger(x.commission_minor))throw Error("Invalid commission entry");
   return sum+x.commission_minor;
 },0);
 const disbursed=payouts.reduce((sum,x)=>{
   if(!minor(x.amount_minor))throw Error("Invalid payout entry");
   return sum+x.amount_minor;
 },0);
 if(!Number.isSafeInteger(earned)||!Number.isSafeInteger(disbursed))
   throw Error("Commission balances exceeded supported bounds");
 return {earnedMinor:earned,paidMinor:disbursed,
   balanceMinor:earned-disbursed,deficitMinor:Math.max(0,disbursed-earned)};
}
export function contractActiveAt(row,day){
 if(!row||row.status!=="active"||!validDay(day))return false;
 return row.effective_from<=day&&(!row.effective_to||day<=row.effective_to);
}
