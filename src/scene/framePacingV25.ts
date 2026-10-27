import type {RenderQuality} from "./AquariumAtmosphere";

/** Render pacing on a visible canvas, not a promised measured device FPS.
 * Balanced spends less GPU time at rest, but permits more frequent redraws
 * during an explicit user touch/drag/orbit; reduced-motion remains conservative.
 */
export function frameIntervalV25(
  quality:RenderQuality,interacting:boolean,reducedMotion:boolean
):number{
  if(!["balanced","high"].includes(quality))throw Error("Invalid render tier");
  if(reducedMotion)return interacting?33:50;
  return quality==="high"?16:interacting?16:33;
}
