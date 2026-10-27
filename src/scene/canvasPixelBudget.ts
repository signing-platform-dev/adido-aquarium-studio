import type {RenderQuality} from "./AquariumAtmosphere";

/** Upper bounds for *pixel area*, not real device benchmark certifications.
 * Protects tablets/desktop-like high-resolution canvases from GPU overdraw.
 */
export const FRAMEBUFFER_PIXEL_LIMIT:Readonly<Record<RenderQuality,number>>=Object.freeze({
  balanced:2_000_000,
  high:3_200_000
});

/**
 * Effective DPR from user-selected tier, existing adaptive downshift, and
 * canvas pixel area. Width and height are CSS pixels, never physical pixels.
 * No device fingerprint, telemetry or persisted GPU characteristics.
 */
export function boundedCanvasPixelRatio(
  cssWidth:number,cssHeight:number,devicePixelRatio:number,
  quality:RenderQuality,adaptiveScale=1
):number{
  if(!Number.isFinite(cssWidth)||cssWidth<=0||
     !Number.isFinite(cssHeight)||cssHeight<=0||
     !Number.isFinite(adaptiveScale)||adaptiveScale<=0||adaptiveScale>1||
     !["balanced","high"].includes(quality))
    throw Error("Invalid private WebGL canvas dimensions or quality");
  const dpr=Number.isFinite(devicePixelRatio)&&devicePixelRatio>0?devicePixelRatio:1;
  const cap=quality==="high"?1.55:1.08;
  const tierRatio=Math.min(dpr,Math.max(.25,cap*adaptiveScale));
  const areaBound=Math.sqrt(FRAMEBUFFER_PIXEL_LIMIT[quality]/(cssWidth*cssHeight));
  // Short upper bound prevents huge allocations but doesn't change any
  // aquarium design, glass material, furniture, light, or selection.
  // An already area-capped canvas must still react to a slow-frame
  // adaptive downshift instead of being pinned at the area ceiling.
  return Math.min(tierRatio,areaBound*adaptiveScale);
}
export function estimatedDrawingBufferPixels(cssWidth:number,cssHeight:number,dpr:number):number{
  if(![cssWidth,cssHeight,dpr].every(x=>Number.isFinite(x)&&x>0))throw Error("Invalid buffer prediction");
  return Math.floor(cssWidth*dpr)*Math.floor(cssHeight*dpr);
}
