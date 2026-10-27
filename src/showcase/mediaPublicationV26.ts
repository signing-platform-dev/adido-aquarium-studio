import {APPROVED_MANUFACTURER_ASSET_IDS,reviewManufacturerAsset,
  type ManufacturerEvidence} from "./assetApproval";
import {PUBLIC_MANUFACTURER_SPEC_SHA256} from "./manufacturerSpecifications";

/** Business intent never constitutes a publishing licence.
 * The two independent release lists have no approved entries today.
 * This gate must remain false unless a reviewed source change explicitly
 * allows the exact asset and its evidence separately.
 */
export function mayExposeRealManufacturerMedia(
  evidence:ManufacturerEvidence|undefined,hostname:string,date:string
):boolean{
  if(!evidence||!APPROVED_MANUFACTURER_ASSET_IDS.includes(evidence.assetId))
    return false;
  return reviewManufacturerAsset(evidence,hostname,date).eligible;
}
/** Separate approval of media is not approval for technical product claims. */
export function manufacturerReleaseStatus():Readonly<{
  licensedMediaCount:number;approvedProductSpecificationCount:number;
  mediaEnabled:boolean;productClaimsEnabled:boolean;
}>{
  return {
    licensedMediaCount:APPROVED_MANUFACTURER_ASSET_IDS.length,
    approvedProductSpecificationCount:Object.keys(PUBLIC_MANUFACTURER_SPEC_SHA256).length,
    mediaEnabled:APPROVED_MANUFACTURER_ASSET_IDS.length>0,
    productClaimsEnabled:Object.keys(PUBLIC_MANUFACTURER_SPEC_SHA256).length>0
  };
}
