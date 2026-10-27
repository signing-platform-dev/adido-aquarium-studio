import * as THREE from "three";
import type { RenderQuality } from "./AquariumAtmosphere";
import type { WaterMood } from "../state/design";
import {makeDepthHaze} from "./depthHazeV24";

/** Locally synthesised, illustrative aquatic backing: no private photos or external textures. */
const PALETTES:Record<WaterMood,{top:readonly [number,number,number];bottom:readonly [number,number,number];light:readonly [number,number,number]}>={
  natural:{top:[43,103,96],bottom:[16,37,37],light:[140,209,188]},
  evening:{top:[36,70,104],bottom:[12,23,42],light:[125,170,205]},
  marine:{top:[20,94,127],bottom:[8,39,68],light:[117,204,225]}
};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const mix=(a:number,b:number,t:number)=>Math.round(a*(1-t)+b*t);

/** Fixed-seed value field. No Math.random means screenshots and memory are reproducible. */
export function backdropPixel(u:number,v:number,mood:WaterMood):readonly [number,number,number,number]{
  u=clamp(u);v=clamp(v);
  const p=PALETTES[mood];
  const vignette=.78+.22*Math.max(0,1-Math.pow(Math.abs(u-.5)*2,1.8));
  const depth=Math.pow(v,.75);
  const shafts=.06*Math.sin(u*18+v*3.7)*Math.sin(u*9.1-v*1.6);
  const bubbles=(Math.sin(u*137.1+v*17.4)*Math.sin(v*181.3-u*43.7))*.028;
  const t=clamp(depth+shafts+bubbles);
  const lift=(1-v)*.07+Math.max(0,.24-Math.abs(u-.34))*Math.max(0,.43-v)*.18;
  const channels=[0,1,2].map(i=>Math.min(255,Math.max(0,
    Math.round(mix(p.top[i],p.bottom[i],t)*vignette+p.light[i]*lift))));
  return [channels[0],channels[1],channels[2],255];
}
export function backdropSize(q:RenderQuality):number{return q==="high"?256:128}
export function makeBackdropTexture(q:RenderQuality,mood:WaterMood):THREE.DataTexture{
  const size=backdropSize(q),bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const rgba=backdropPixel(x/(size-1),1-y/(size-1),mood),offset=(y*size+x)*4;
    for(let i=0;i<4;i++)bytes[offset+i]=rgba[i];
  }
  const texture=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

/** Exposes enough aquascape depth on Balanced without framebuffer refraction. */
export function makeOpticalStudio(q:RenderQuality,mood:WaterMood):THREE.Group{
  const root=new THREE.Group();
  root.name="V6 independent mood-aware aquatic optics";
  const backgroundTexture=makeBackdropTexture(q,mood);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(4.405,2.405),
    new THREE.MeshBasicMaterial({map:backgroundTexture,toneMapped:false,side:THREE.FrontSide}));
  back.name="aquatic-backdrop";
  back.position.set(0,1.32,-.925);
  root.add(back);
  // One small, generated alpha texture gently separates the dark backplane
  // from the fish and plants; works even in Balanced without extra lights.
  root.add(makeDepthHaze(q,mood));
  const pal=PALETTES[mood];
  const led=new THREE.Mesh(new THREE.BoxGeometry(4.18,.027,.058),
    new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(pal.light[0]/255,pal.light[1]/255,pal.light[2]/255),
      toneMapped:false}));
  led.name="concealed-led-simulation";
  led.position.set(0,2.565,-.17);
  root.add(led);
  const filament=new THREE.Mesh(new THREE.PlaneGeometry(4.10,.030),
    new THREE.MeshBasicMaterial({color:0xdffaf2,transparent:true,opacity:q==="high"?.40:.22,
      depthWrite:false,side:THREE.DoubleSide}));
  filament.name="waterline-gleam";
  filament.position.set(0,2.495,.931);
  root.add(filament);
  return root;
}

export type StudioView="orbit"|"front"|"top";
export type StudioFamily="compact"|"statement"|"integrated";
export interface StudioFrame{
  position:readonly [number,number,number];
  target:readonly [number,number,number];
  distance:number;
}
/** Conservative physical framing: mobile narrowness, cabinet, and media-wall height.
 * Distances are in abstract scene units; never a real tank/viewing measurement.
 */
export function studioFrame(aspect:number,family:StudioFamily,scaleX:number,scaleY:number,view:StudioView):StudioFrame{
  const safeAspect=Number.isFinite(aspect)?Math.max(.48,Math.min(2.8,aspect)):1;
  const sx=Math.max(.7,Math.min(2.6,scaleX));
  const sy=Math.max(.5,Math.min(2,scaleY));
  const integrated=family==="integrated";
  const targetY=integrated?1.92:.49+(sy-1)*.50;
  const spanWidth=(integrated?5.23:4.68)*sx;
  const spanHeight=integrated?7.8:1.95+2.95*sy;
  const spanDepth=2.05;
  const verticalTan=Math.tan(39*Math.PI/360);
  const observedW=view==="top"?spanWidth:spanWidth*.88+spanDepth*.38;
  const observedH=view==="top"?spanDepth:spanHeight;
  const distance=Math.max(6.2,Math.min(30,
    Math.max(observedW/(2*verticalTan*safeAspect),observedH/(2*verticalTan))*(integrated?1.31:1.26)));
  const direction:readonly [number,number,number]=
    view==="front"?[0,.13,.991]:view==="top"?[.001,.995,.098]:[.45,.25,.857];
  const size=Math.hypot(...direction);
  const target:[number,number,number]=[0,view==="top"?1.32*sy:targetY,0];
  return {
    position:[direction[0]/size*distance,direction[1]/size*distance+target[1],direction[2]/size*distance],
    target,distance
  };
}
