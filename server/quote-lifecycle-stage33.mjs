/** Stage 33: State of an issued, manually delivered quotation.
 * No online payment, order confirmation or digital signature is performed.
 * Status must never be inferred solely from a design preview or draft.
 */
export function calendarExpiry(yyyyMmDd,nowMs=Date.now()){
  if(typeof yyyyMmDd!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(yyyyMmDd)||
     !Number.isFinite(nowMs))return null;
  const day=new Date(yyyyMmDd+"T00:00:00Z");
  if(!Number.isFinite(day.valueOf())||day.toISOString().slice(0,10)!==yyyyMmDd)return null;
  const end=day.valueOf()+86_400_000-1;
  return {expired:nowMs>end,endTimeUtc:new Date(end).toISOString()};
}
export function quoteDecisionWindow({status,quoteStatus,validUntil,alreadyDecided,
  delivered,nowMs=Date.now()}){
  const expiry=calendarExpiry(validUntil,nowMs);
  const isIssued=delivered===true&&quoteStatus==="approved";
  const open=isIssued&&status==="quoted"&&alreadyDecided!==true;
  const expiresOnValidDate=expiry!==null;
  const canAccept=open&&expiresOnValidDate&&!expiry.expired;
  const canDecline=open&&expiresOnValidDate;
  return {
    issued:isIssued,
    expired:expiry?.expired??true,
    canAccept,canDecline,canRespond:canAccept||canDecline,
    needsHumanVerification:true,
    paymentAvailable:false,
    bindingOnlineOrder:false,
    reason:!isIssued?"not-issued":alreadyDecided?"already-responded":
      status!=="quoted"?"not-open":!expiry?"invalid-expiry":
      expiry.expired?"expired":"available"
  };
}
/** The issuer must not be identical to the manufacturer who approved the
 * draft. A truthful document reference is still required outside this check.
 */
export function distinctQuoteApprover(approvedBy,staffEmail){
  return typeof approvedBy==="string"&&typeof staffEmail==="string"&&
    approvedBy.includes("@")&&staffEmail.includes("@")&&
    approvedBy.trim().toLowerCase()!==staffEmail.trim().toLowerCase();
}
