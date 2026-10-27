import type {Kind} from "./projects";
import {validCalendarDate} from "./assetApproval";

/**
 * Manufacturer submissions are reviewed OUTSIDE the public repository.
 * These are evidence *references*, never contracts, signatures, client addresses
 * or scanned documents. Do not use illustrative default dimensions as specs.
 */
export interface ManufacturerProductEvidence {
  productId:string;
  family:Kind;
  publicModelName:string;
  lengthCm:number;
  depthCm:number;
  heightCm:number;
  glassSpecificationRef:string;
  cabinetLoadAssessmentRef:string;
  electricalInstallationRef:string;
  filtrationCompatibilityRef:string;
  serviceAreaApprovalRef:string;
  warrantyTermsRef:string;
  quoteAuthorityRef:string;
  manufacturerSignoffRef:string;
  documentationCheckedOn:string;
  permissionForProductClaims:boolean;
  independentTechnicalReviewComplete:boolean;
  /** Hash of the separately signed/sanitised public specification payload. */
  publicSpecificationSha256:string;
}
export interface ProductReview { reviewReady:boolean; blockers:readonly string[] }

const safeRef=(v:unknown)=>typeof v==="string"&&
  v.trim().length>=8&&v.trim().length<=180;
const idPattern=/^[a-z0-9][a-z0-9-]{3,75}$/;
const dimension=(n:unknown)=>typeof n==="number"&&Number.isFinite(n)&&
  n>=10&&n<=600;

/** Review-readiness NEVER equates to a saleable or installable product. */
export function reviewManufacturerProduct(
  record:ManufacturerProductEvidence|undefined
):ProductReview {
  if(!record)return {reviewReady:false,blockers:["Manufacturer specifications not supplied"]};
  const blockers:string[]=[];
  if(!idPattern.test(record.productId))
    blockers.push("Unsafe or missing manufacturer product identifier");
  if(!["compact","statement","integrated"].includes(record.family))
    blockers.push("Unrecognised manufacturer format");
  if(!safeRef(record.publicModelName))
    blockers.push("Unapproved or missing public product name");
  if(![record.lengthCm,record.depthCm,record.heightCm].every(dimension))
    blockers.push("Unverified numerical product dimensions");
  for(const [label,ref] of [
    ["glass specification",record.glassSpecificationRef],
    ["cabinet load assessment",record.cabinetLoadAssessmentRef],
    ["electrical installation",record.electricalInstallationRef],
    ["filtration compatibility",record.filtrationCompatibilityRef],
    ["delivery/service area",record.serviceAreaApprovalRef],
    ["warranty",record.warrantyTermsRef],
    ["quotation authority",record.quoteAuthorityRef],
    ["manufacturer signoff",record.manufacturerSignoffRef]
  ] as const) if(!safeRef(ref))blockers.push("Missing "+label+" reference");
  if(!validCalendarDate(record.documentationCheckedOn))
    blockers.push("Invalid manufacturer documentation review date");
  if(record.permissionForProductClaims!==true)
    blockers.push("Product-claim publication rights not approved");
  if(record.independentTechnicalReviewComplete!==true)
    blockers.push("Independent technical review not complete");
  if(!/^[0-9a-f]{64}$/.test(record.publicSpecificationSha256))
    blockers.push("Missing approved public specification digest");
  return {reviewReady:blockers.length===0,blockers};
}

/** An independent, code-reviewed release allowlist is required in ADDITION to
 * documentary evidence. Today it deliberately contains zero products.
 * Do not put manufacturer/client information or paperwork here.
 */
export const PUBLIC_MANUFACTURER_SPEC_SHA256:Readonly<Record<string,string>>=
  Object.freeze({});
export function mayPublishManufacturerProduct(
  record:ManufacturerProductEvidence|undefined,
  releasedDigests:Readonly<Record<string,string>>=PUBLIC_MANUFACTURER_SPEC_SHA256
):boolean {
  if(!record||!reviewManufacturerProduct(record).reviewReady)return false;
  // No fallback, partial match, or 'approved' input flag can publish a record.
  return Object.hasOwn(releasedDigests,record.productId)&&
    releasedDigests[record.productId]===record.publicSpecificationSha256;
}

export const CURRENT_MANUFACTURER_CATALOG:readonly ManufacturerProductEvidence[]=
  Object.freeze([]);
