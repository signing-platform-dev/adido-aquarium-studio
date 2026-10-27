import {studies} from "./projects";

/** Private source inventory IDs only. No media, customer identity, EXIF,
 * rights paperwork or signed material ever belongs in public builds.
 */
export const PRIVATE_VIDEO_REFERENCE_IDS:readonly string[]=Object.freeze([
  "1000146685","1000146687"
]);
export const PRIVATE_PHOTO_REFERENCE_IDS:readonly string[]=Object.freeze(
  studies.flatMap(s=>s.photos.map(p=>p.id))
);
export interface RightsInventorySummary {
  privatePhotos:number;
  privateVideos:number;
  publishedManufacturerAssets:number;
  publishedTechnicalModels:number;
}
export function publicRightsStatus():RightsInventorySummary{
  return {
    privatePhotos:PRIVATE_PHOTO_REFERENCE_IDS.length,
    privateVideos:PRIVATE_VIDEO_REFERENCE_IDS.length,
    publishedManufacturerAssets:0,
    publishedTechnicalModels:0
  };
}
/** No publicly served URLs can be synthesized from these source reference IDs. */
export function publicAssetUrlForPrivateReference(_privateId:string):null{return null;}
