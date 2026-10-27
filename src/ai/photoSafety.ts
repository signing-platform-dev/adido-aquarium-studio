/** Bound room-photo decode dimensions before any persistent browser canvas copy.
 * This does NOT prevent the temporary browser decoder allocation itself,
 * so the 8 MiB file cap is still required. Nothing leaves the browser.
 */
export const ROOM_PHOTO_LONG_EDGE=1180;
export const ROOM_PHOTO_MAX_DECODE_PIXELS=24_000_000;
export function boundedRoomPhotoDimensions(
  sourceWidth:number,sourceHeight:number,
  maxEdge=ROOM_PHOTO_LONG_EDGE,maxPixels=ROOM_PHOTO_MAX_DECODE_PIXELS
):Readonly<{width:number;height:number}>{
  if(!Number.isSafeInteger(sourceWidth)||!Number.isSafeInteger(sourceHeight)||
    sourceWidth<=0||sourceHeight<=0||
    !Number.isSafeInteger(maxEdge)||maxEdge<=0||
    !Number.isSafeInteger(maxPixels)||maxPixels<=0)
    throw Error("Invalid room photo dimensions");
  if(sourceWidth*sourceHeight>maxPixels)
    throw Error("This room photo is too large to process on a phone. Resize it before retrying.");
  const scale=Math.min(1,maxEdge/Math.max(sourceWidth,sourceHeight));
  return {width:Math.max(1,Math.round(sourceWidth*scale)),
          height:Math.max(1,Math.round(sourceHeight*scale))};
}
