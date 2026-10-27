/**
 * Stage 34: receipt-bound customer tracking projection.
 * Never expose staff audit evidence, finance amounts, private identities,
 * installation addresses or an unissued manufacturer quote.
 */
export const DELIVERY_STAGES=Object.freeze([
  "materials_reviewed","fabrication_started","quality_review",
  "ready_for_handover","handover_recorded"
]);
const ACTIVE_STATES=new Set([
  "new","reviewing","quoted","accepted","in_production","ready","completed","closed"
]);
export function customerTrackingSummary(enquiry,milestone=null,issued=false){
  if(!enquiry||!ACTIVE_STATES.has(enquiry.status)||
     typeof enquiry.updated_at!=="string")return null;
  const hasIssuedQuote=issued===true&&enquiry.quote_status==="approved";
  const afterAcceptance=["accepted","in_production","ready","completed"].includes(enquiry.status);
  const stage=afterAcceptance&&milestone&&DELIVERY_STAGES.includes(milestone.stage)?
    milestone.stage:null;
  return {
    ticket:enquiry.ticket,
    status:enquiry.status,
    updatedAt:enquiry.updated_at,
    quoteReady:hasIssuedQuote&&["quoted","accepted","in_production","ready","completed"].includes(enquiry.status),
    ...(stage?{lastRecordedMilestone:stage}:{}),
    milestoneVerifiedForCustomer:false,
    paymentAvailable:false,
    notice:stage?
      "Manufacturer progress was recorded by staff, not independently verified as physical completion.":
      "This is an enquiry status, not a guaranteed delivery date or payment instruction."
  };
}
/** Manual message drafts must not be labelled sent when they refer to a
 * superseded enquiry revision or a state that no longer supports the template.
 */
export function manualDispatchStillCurrent(draft,enquiry,templateStates){
  return !!draft&&!!enquiry&&
    draft.status==="draft"&&
    Number.isSafeInteger(draft.source_revision)&&
    draft.source_revision===enquiry.revision&&
    Array.isArray(templateStates)&&templateStates.includes(enquiry.status);
}
