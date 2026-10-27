import * as THREE from "three";
import type {RenderQuality} from "./AquariumAtmosphere";
import type {WaterMood} from "../state/design";

/** Subtle, deterministic underwater scattering painted behind the plants/fish.
 * Independent of supplier scans, room photos, neural models and downloads.
 * This is an art-direction approximation, not physically measured attenuation.
 */
const TINT:Readonly<Record<WaterMood,readonly [number,number,number]>>={
  natural:[165,220,200],
  evening:[122,170,218],
  marine:[113,202,231]
};
export function depthHazeDimensions(quality:RenderQuality){
  if(quality==="balanced")return {width:64,height:48};
  if(quality==="high")return {width:128,height:96};
  throw Error("Unsupported depth haze render quality");
}
export function depthHazePixel(
  u:number,v:number,mood:WaterMood
):readonly [number,number,number,number] {
  if(![u,v].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!Object.hasOwn(TINT,mood))
    throw Error("Invalid underwater haze sample");
  // UV origin is the bottom left. A wide glancing top-light shaft adds depth
  // while a feathered vignette preserves actual aquascape silhouettes.
  const x=(u-.45)/.66,y=(v-.72)/.8;
  const feather=Math.exp(-(x*x+y*y)*1.5);
  const rise=.15+.85*v;
  const opacity=Math.max(0,Math.min(1,(.055+.38*feather)*rise));
  const c=TINT[mood];
  return [c[0],c[1],c[2],Math.round(255*opacity)];
}
export function makeDepthHaze(quality:RenderQuality,mood:WaterMood):THREE.Mesh{
  const {width,height}=depthHazeDimensions(quality);
  const bytes=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const p=depthHazePixel(x/(width-1),y/(height-1),mood);
    bytes.set(p,(y*width+x)*4);
  }
  const tex=new THREE.DataTexture(bytes,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearFilter;
  tex.generateMipmaps=false;
  tex.needsUpdate=true;
  const mat=new THREE.MeshBasicMaterial({
    map:tex,transparent:true,opacity:quality==="high"?.70:.48,
    side:THREE.FrontSide,depthWrite:false,toneMapped:false
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4.35,2.32),mat);
  mesh.name="local-optical-depth-haze";
  mesh.position.set(0,1.32,-.913);
  mesh.renderOrder=0;
  return mesh;
}
