/** Stage 37: documentary, non-activating release assessment.
 * A completed checklist does not authorize deployment or enable commerce.
 */
export const VISUAL_REQUIREMENTS=Object.freeze([
  "clean_build","complete_automated_tests","desktop_browser_qa","physical_android_qa",
  "keyboard_accessibility","gpu_performance","media_rights","privacy_review",
  "immutable_asset_provenance","worker_isolation","rollback_exercise"
]);
export const COMMERCIAL_REQUIREMENTS=Object.freeze([
  ...VISUAL_REQUIREMENTS,"manufacturer_engineering_approval","licensed_product_catalogue",
  "signed_partner_contract","approved_privacy_and_consumer_terms","verified_business_contacts",
  "cloudflare_access_roles","abuse_controls","d1_backup_restore",
  "full_quote_and_refund_qa","external_finance_reconciliation",
  "independent_security_assessment","retention_and_incident_process",
  "support_operations","owner_launch_authorization"
]);
export function validateEvidence(value,name){
  if(!value||typeof value!=="object"||value.requirement!==name||
     value.status!=="verified"||typeof value.reference!=="string"||
     value.reference.trim().length<8||value.reference.length>200||
     typeof value.reviewer!=="string"||value.reviewer.trim().length<3||
     value.reviewer.length>120)return false;
  if(typeof value.checkedOn!=="string"||
     !/^\d{4}-\d{2}-\d{2}$/.test(value.checkedOn))return false;
  const parsed=new Date(value.checkedOn+"T00:00:00Z");
  return Number.isFinite(parsed.getTime())&&
    parsed.toISOString().slice(0,10)===value.checkedOn &&
    parsed.getTime()<=Date.now()+86_400_000;
}
export function assessReleaseReadiness({scope="visual",evidence=[]}={}){
  if(scope!=="visual"&&scope!=="commercial")throw Error("Unsupported release scope");
  if(!Array.isArray(evidence)||evidence.length>100)throw Error("Invalid release evidence");
  const expected=scope==="visual"?VISUAL_REQUIREMENTS:COMMERCIAL_REQUIREMENTS;
  const accepted=new Set(),invalid=[];
  for(const entry of evidence){
    const id=entry?.requirement;
    if(typeof id!=="string"||!expected.includes(id)||
       accepted.has(id)||!validateEvidence(entry,id)){
      invalid.push(typeof id==="string"?id:"unknown");continue;
    }
    accepted.add(id);
  }
  const missing=expected.filter(id=>!accepted.has(id));
  return {
    scope,decision:missing.length||invalid.length?"NO_GO":"READY_FOR_OWNER_REVIEW",
    missing,invalid,verifiedCount:accepted.size,requiredCount:expected.length,
    activated:false,customerIntakeEnabled:false,paymentsEnabled:false,
    nextAction:missing.length||invalid.length?"Obtain original independent evidence":
      "Owner must independently confirm documents and separately authorize any deployment.",
    notice:"Passing a documentary checklist never activates a Worker, a payment or commercial intake."
  };
}
