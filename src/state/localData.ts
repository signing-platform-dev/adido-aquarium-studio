import {STORAGE_KEY} from "./design";

/** Dedicated first-party studio keys; never clear unrelated origin data. */
export const GALLERY_STORAGE_KEY="aquaform-personal-concepts-v1";
export const STUDIO_LOCAL_KEYS=Object.freeze([STORAGE_KEY,GALLERY_STORAGE_KEY] as const);

export interface LocalEraseResult{
  removed:readonly string[];
  blocked:readonly string[];
}
/** Triggered only by a user's explicit deletion action. Browser caches,
 * downloaded designs/photos and AI weights are separate and not erased here.
 */
export function eraseStudioLocalDrafts(store:Pick<Storage,"removeItem">):LocalEraseResult{
  const removed:string[]=[];
  const blocked:string[]=[];
  for(const key of STUDIO_LOCAL_KEYS){
    try{store.removeItem(key);removed.push(key)}
    catch{blocked.push(key)}
  }
  return {removed,blocked};
}
