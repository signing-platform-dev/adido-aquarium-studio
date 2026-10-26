/** Stage 5B contracts. A product concept is not an item for sale until manufacturer review. */
export const PRODUCT_FAMILIES=Object.freeze(["compact","statement","integrated"]);
export const ORDER_MILESTONES=Object.freeze([
  "materials_reviewed","fabrication_started","quality_review","ready_for_handover","handover_recorded"
]);
export const DELIVERY_CHANNELS=Object.freeze(["email","whatsapp","in_person","other"]);
const trim=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const validSku=v=>typeof v==="string"&&/^[A-Z0-9][A-Z0-9-]{3,39}$/.test(v);
export function validateCatalogueDraft(x){
  if(!x||typeof x!=="object"||!validSku(x.sku))throw Error("Invalid catalogue reference");
  const name=trim(x.name,120),description=trim(x.description,800);
  const family=trim(x.family,40),specification=trim(x.specification,1200);
  if(name.length<4||!PRODUCT_FAMILIES.includes(family)||specification.length<15)
    throw Error("Catalogue needs a product name, family and descriptive draft specification");
  // Manufacturer owns exact feasibility, finishes, dimensions and pricing.
  return {sku:x.sku,name,description,family,specification};
}
export function validateCatalogueApproval(x){
  const evidence=trim(x.evidence,200);
  if(evidence.length<8)throw Error("Documented manufacturer approval evidence required");
  if(x.confirmManufacturing!==true)throw Error("Manufacturer must explicitly confirm feasibility review");
  return {evidence};
}
export function validateDispatch(x){
  const channel=trim(x.channel,24),reference=trim(x.reference,200);
  if(!DELIVERY_CHANNELS.includes(channel)||reference.length<8)
    throw Error("Record a genuine external delivery channel and evidence reference");
  return {channel,reference};
}
export function validateCustomerDecision(x){
  if(!["accept","decline"].includes(x.decision)||x.acknowledged!==true)
    throw Error("Explicit quotation decision and acknowledgement required");
  if(typeof x.quoteHash!=="string"||!/^[0-9a-f]{64}$/.test(x.quoteHash))
    throw Error("Exact quotation fingerprint required");
  return {decision:x.decision,quoteHash:x.quoteHash};
}
export function validateMilestone(x,last){
  if(typeof x.stage!=="string"||!ORDER_MILESTONES.includes(x.stage))
    throw Error("Unknown production milestone");
  const index=ORDER_MILESTONES.indexOf(x.stage);
  const previous=last===null?-1:ORDER_MILESTONES.indexOf(last);
  if((last!==null && previous===-1) || index!==previous+1)
    throw Error("Production milestones must be recorded in sequence");
  const evidence=trim(x.evidence,240);
  if(evidence.length<8)throw Error("Documentary milestone reference required");
  return {stage:x.stage,evidence};
}
export function publicQuotePayload(raw){
  const quote=JSON.parse(raw);
  const allowed=["currency","items","deliveryMinor","installationMinor","taxMinor",
    "totalMinor","validUntil","qualifications","manufacturerReference"];
  return Object.fromEntries(allowed.map(k=>[k,quote[k]??null]));
}
