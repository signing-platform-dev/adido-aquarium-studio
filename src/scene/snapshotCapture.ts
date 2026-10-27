import * as THREE from "three";

/** User-invoked only. An explicit, bounded framebuffer copy replaces the
 * expensive always-preserved WebGL drawing buffer. It does not upload pixels.
 */
export const SNAPSHOT_MAX_EDGE = 1600;
export interface SnapshotDimensions { width:number;height:number }
export function boundedSnapshotDimensions(width:number,height:number,maxEdge=SNAPSHOT_MAX_EDGE):SnapshotDimensions {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||
     !Number.isFinite(maxEdge)||maxEdge<1)throw Error("Invalid capture dimensions");
  const w=Math.trunc(width),h=Math.trunc(height);
  const ratio=Math.min(1,maxEdge/Math.max(w,h));
  return {width:Math.max(1,Math.floor(w*ratio)),
          height:Math.max(1,Math.floor(h*ratio))};
}
/** WebGL readPixels has its origin at bottom-left; canvas ImageData has
 * its origin at top-left. Return a new array, leaving the GPU copy intact.
 */
export function flipSnapshotRows(raw:Uint8Array,width:number,height:number):Uint8ClampedArray {
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||
     width<1||height<1||width>SNAPSHOT_MAX_EDGE||height>SNAPSHOT_MAX_EDGE||
     raw.length!==width*height*4)throw Error("Invalid framebuffer readback size");
  const flipped=new Uint8ClampedArray(raw.length);
  const stride=width*4;
  for(let y=0;y<height;y++){
    const row=raw.subarray((height-1-y)*stride,(height-y)*stride);
    flipped.set(row,y*stride);
  }
  return flipped;
}

/** Renderer state is restored in finally even if rendering or pixel read fails.
 * Caller must have obtained a user action; no continuous WebGL buffer copies.
 */
export function captureAquariumSnapshot(
  renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera
):string {
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());
  const {width,height}=boundedSnapshotDimensions(size.width,size.height);
  const target=new THREE.WebGLRenderTarget(width,height,{
    depthBuffer:true,stencilBuffer:false,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter
  });
  target.texture.colorSpace=THREE.SRGBColorSpace;
  const previous=renderer.getRenderTarget();
  const rgba=new Uint8Array(width*height*4);
  try{
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,width,height,rgba);
  }finally{
    renderer.setRenderTarget(previous);
    target.dispose();
  }
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{willReadFrequently:false});
  if(!ctx)throw Error("Canvas export is unavailable");
  const image=ctx.createImageData(width,height);
  image.data.set(flipSnapshotRows(rgba,width,height));
  ctx.putImageData(image,0,0);
  return canvas.toDataURL("image/png");
}
