/** Browser-independent camera policy shared by touch and keyboard zoom controls.
 * Bounds operate in the virtual studio, not real installation dimensions.
 */
export function boundedCameraDistance(
  distance:number,factor:number,minDistance:number,maxDistance:number
):number{
  if(![distance,factor,minDistance,maxDistance].every(Number.isFinite)||
     distance<=0||factor<=0||minDistance<=0||maxDistance<minDistance)
    throw Error("Invalid 3D camera zoom parameters");
  return Math.max(minDistance,Math.min(maxDistance,distance*factor));
}
