/**
 * Review-only provenance gate for future manufacturer-supplied 3D scans, material
 * samples and installation photographs. NOTHING here grants publication rights.
 *
 * The existing 12 source references remain private and cannot be published by
 * simply changing a front-end flag. Approval needs off-repo documentation and
 * a separate, reviewed publishing step.
 */
export type AssetPurpose="portfolio_photo"|"portfolio_video"|"material_scan"|"product_glb";
export interface ManufacturerEvidence{
  assetId:string;
  purpose:AssetPurpose;
  manufacturer:string;
  sourceOwner:string;
  projectReference:string;
  permissionReference:string;
  attribution:string;
  permittedHosts:readonly string[];
  explicitlyApprovedForPublicDisplay:boolean;
  manufacturerConfirmedProduct:boolean;
  residenceConsentReference?:string;
  hasIdentifiablePeople:boolean;
  peopleConsentReference?:string;
  expiresOn?:string;
  sha256:string;
}
export interface ReviewResult{eligible:boolean;reasons:string[]}
const ref=(s:unknown,n=180)=>typeof s==="string"&&s.trim().length>=8&&s.trim().length<=n;
/** A date such as 2026-02-30 must not silently roll into the next month. */
export function validCalendarDate(value:unknown):value is string{
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(value+"T00:00:00Z");
  return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===value;
}
export function reviewManufacturerAsset(
  evidence:ManufacturerEvidence|undefined,
  hostname:string,
  nowDate:string
):ReviewResult{
  const reasons:string[]=[];
  if(!evidence)return {eligible:false,reasons:["No independent manufacturer evidence supplied"]};
  if(!/^[a-z0-9][a-z0-9-]{3,75}$/.test(evidence.assetId))
    reasons.push("Missing safe asset identifier");
  if(!["portfolio_photo","portfolio_video","material_scan","product_glb"].includes(evidence.purpose))
    reasons.push("Unsupported source asset purpose");
  for(const [label,value] of [
    ["manufacturer",evidence.manufacturer],["source owner",evidence.sourceOwner],
    ["project record",evidence.projectReference],["signed media grant",evidence.permissionReference],
    ["attribution",evidence.attribution]
  ] as const)if(!ref(value))reasons.push("Missing "+label+" reference");
  if(evidence.explicitlyApprovedForPublicDisplay!==true)
    reasons.push("Public publication consent not confirmed");
  if(evidence.manufacturerConfirmedProduct!==true)
    reasons.push("Manufacturer product reference not confirmed");
  if(!Array.isArray(evidence.permittedHosts)||!evidence.permittedHosts.includes(hostname)||
     evidence.permittedHosts.some(h=>!/^[a-z0-9][a-z0-9.-]+[a-z0-9]$/.test(h)))
    reasons.push("Hostname is not explicitly within the media licence");
  if(!/^[a-f0-9]{64}$/.test(evidence.sha256))
    reasons.push("Missing immutable SHA-256 digest");
  if(typeof evidence.hasIdentifiablePeople!=="boolean")
    reasons.push("Whether people are identifiable must be explicitly reviewed");
  if(evidence.hasIdentifiablePeople&&!ref(evidence.peopleConsentReference))
    reasons.push("Identifiable person consent missing");
  if(["portfolio_photo","portfolio_video"].includes(evidence.purpose)&&!ref(evidence.residenceConsentReference))
    reasons.push("Property owner / interior publishing consent missing");
  if(evidence.expiresOn){
    if(!validCalendarDate(evidence.expiresOn)||evidence.expiresOn<nowDate)
      reasons.push("Publication permission has expired or has an invalid date");
  }
  if(!validCalendarDate(nowDate))reasons.push("Invalid evaluation date");
  return {eligible:reasons.length===0,reasons};
}
/** Zero manufacturer assets are cleared today. Never embed actual image bytes,
 * signed agreements, customer names or EXIF in the source/public manifest.
 */
export const APPROVED_MANUFACTURER_ASSET_IDS:readonly string[]=Object.freeze([]);
