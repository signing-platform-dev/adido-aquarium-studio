/** Stage 32: Explicit least-privilege response projections for private staff APIs.
 * Never serialize raw SQL rows to all authenticated roles. An Access login
 * proves identity, not entitlement to all customer records.
 */
const SHARED=["ticket","status","quote_status","revision","created_at","updated_at"];
const STAFF=["name","email","phone","location","note","design_json","quote_json",
  "consent_version","consent_at","approved_by","approval_reference","approved_at"];
const MANUFACTURER=["design_json","quote_json","approved_by","approval_reference","approved_at"];
export function projectEnquiryForRole(row,identity){
  if(!row||!identity||(!identity.staff&&!identity.manufacturer&&!identity.finance))
    return null;
  const keys=identity.staff?[...SHARED,...STAFF]:
    identity.manufacturer?[...SHARED,...MANUFACTURER]:SHARED;
  const out=Object.create(null);
  for(const key of keys)if(Object.hasOwn(row,key))out[key]=row[key];
  return out;
}
export function projectEnquiryListForRole(rows,identity){
  if(!Array.isArray(rows)||rows.length>75)return null;
  if(!identity||(!identity.staff&&!identity.manufacturer&&!identity.finance))return null;
  return rows.map(row=>{
    const keys=identity.staff?["ticket","name","location","status","quote_status","created_at","updated_at","revision"]:SHARED;
    return Object.fromEntries(keys.filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]));
  });
}
/** Limit token validity even for validly signed but badly configured sessions.
 * Access should issue short-lived tokens; this does not replace live Access
 * application policy or key validation.
 */
export function accessClaimsWithinLifetime(claims,nowMs=Date.now()){
  if(!claims||typeof claims!=="object"||
     !Number.isFinite(nowMs)||!Number.isSafeInteger(claims.exp))return false;
  const expMs=claims.exp*1000;
  if(!Number.isFinite(expMs)||expMs<=nowMs||expMs>nowMs+24*60*60*1000)return false;
  if(claims.nbf!==undefined &&
     (!Number.isSafeInteger(claims.nbf)||claims.nbf*1000>nowMs+30_000))return false;
  if(claims.iat!==undefined &&
     (!Number.isSafeInteger(claims.iat)||claims.iat*1000>nowMs+30_000||
       claims.iat>claims.exp))return false;
  return true;
}
