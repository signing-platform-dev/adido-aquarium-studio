/** Central design placement ceiling: matches persisted/share-link validation. */
export const MAX_PLACEMENTS=120;
export function canAddPlacement(currentCount:number):boolean{
  return Number.isSafeInteger(currentCount)&&currentCount>=0&&currentCount<MAX_PLACEMENTS;
}
