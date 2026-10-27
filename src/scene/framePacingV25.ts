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

/** Time step between rendered (not merely requested) animation frames. */
export function renderedFrameDeltaSeconds(nowMs:number,previousRenderMs:number):number{
  if(!Number.isFinite(nowMs)||!Number.isFinite(previousRenderMs)||
     nowMs<0||previousRenderMs<=0||nowMs<=previousRenderMs)return 0;
  return Math.min((nowMs-previousRenderMs)/1000,0.05);
}
