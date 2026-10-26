import * as THREE from "three";
import type { AquariumOptions } from "../state/design";
import type { RenderQuality } from "./AquariumAtmosphere";

export type CabinetFinish = AquariumOptions["finish"];
export type FaceRole = "front" | "body";
export interface SurfaceSample {r:number;g:number;b:number;height:number}
export interface FinishSpecification {
  name:string;roughness:number;metalness:number;
  /** Visual styling only, never a material specification or supplier SKU. */
  category:"timber-concept"|"stone-effect-concept"|"paint-concept";
}
export const FINISH_SPECS:Record<CabinetFinish,FinishSpecification>={
  black:{name:"Matte black",roughness:.69,metalness:0,category:"paint-concept"},
  oak:{name:"Light wood",roughness:.72,metalness:0,category:"timber-concept"},
  walnut:{name:"Dark walnut",roughness:.68,metalness:0,category:"timber-concept"},
  ivory:{name:"Soft ivory",roughness:.58,metalness:0,category:"paint-concept"},
  marble:{name:"Marble effect",roughness:.34,metalness:0,category:"stone-effect-concept"},
  graphite:{name:"Graphite",roughness:.55,metalness:.04,category:"paint-concept"}
} as const;
const fract=(v:number)=>v-Math.floor(v);
const noise=(x:number,y:number)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
const smooth=(t:number)=>t*t*(3-2*t);
function valueNoise(x:number,y:number):number{
  const i=Math.floor(x),j=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y));
  const a=noise(i,j)*(1-u)+noise(i+1,j)*u;
  const b=noise(i,j+1)*(1-u)+noise(i+1,j+1)*u;
  return a*(1-v)+b*v;
}
const byte=(n:number)=>Math.max(0,Math.min(255,Math.round(n)));

/** Deterministic, pure material swatches for tests and low-bandwidth texture generation.
 * Neither the marble nor wood patterns are scans of actual manufacturer finishes.
 */
export function sampleFinish(finish:CabinetFinish,u:number,v:number):SurfaceSample {
  u=Math.max(0,Math.min(1,u));v=Math.max(0,Math.min(1,v));
  const grain=valueNoise(u*7,v*3);
  const fine=valueNoise(u*56,v*64);
  let r=0,g=0,b=0,height=.5;
  switch(finish){
    case "oak":
    case "walnut":{
      const warp=Math.sin(v*15+grain*4)*.014 + (grain-.5)*.055;
      const rings=Math.sin((u+warp)*170+Math.sin(v*35)*.45);
      const pores=Math.sin(u*335+fine*3)*.09;
      const light=rings*.085+(grain-.5)*.11+pores+(fine-.5)*.025;
      const base=finish==="oak"?[178,144,106]:[103,70,51];
      const strength=finish==="oak"?106:84;
      [r,g,b]=[base[0]+light*strength,base[1]+light*strength*.84,base[2]+light*strength*.63];
      height=.5+light*.42;
      break;
    }
    case "marble":{
      const turbulence=valueNoise(u*3.5,v*5)*.11+valueNoise(u*15,v*17)*.029;
      const phase=(u*.73+v*.29+turbulence)*28.2;
      const vein=Math.pow(Math.max(0,1-Math.abs(Math.sin(phase))),17);
      const minor=Math.pow(Math.max(0,1-Math.abs(Math.sin(phase*2.7+2.1))),27);
      const shade=(grain-.5)*13+vein*72+minor*23;
      [r,g,b]=[228-shade,224-shade*.93,213-shade*.83];
      height=.52+(grain-.5)*.06-vein*.035;
      break;
    }
    default:{
      const base:Record<"black"|"ivory"|"graphite",number[]>={
        black:[38,47,46],ivory:[229,224,210],graphite:[58,66,68]
      };
      const color=base[finish];
      const graininess=(fine-.5)*9+(grain-.5)*5;
      [r,g,b]=color.map(a=>a+graininess);
      height=.5+(fine-.5)*.028;
    }
  }
  return {r:byte(r),g:byte(g),b:byte(b),height:Math.max(0,Math.min(1,height))};
}
export function textureSize(quality:RenderQuality):number{
  return quality==="high"?256:128;
}
function makeTexture(data:Uint8Array,size:number,srgb:boolean):THREE.DataTexture{
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=2;
  if(srgb)texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  return texture;
}
/** Surface micro-relief is deliberately conceptual rather than an actual scanned supplier finish.
 * Maps are local-only and transient. No proprietary or private customer media.
 */
export function normalFromHeight(left:number,right:number,up:number,down:number,
  strength=.95):readonly [number,number,number]{
  const x=(left-right)*strength,y=(up-down)*strength;
  const length=Math.hypot(x,y,1);
  return [byte((x/length*.5+.5)*255),byte((y/length*.5+.5)*255),
    byte((1/length*.5+.5)*255)];
}
export function roughnessForFinish(finish:CabinetFinish,height:number):number{
  const base=FINISH_SPECS[finish].roughness;
  // Grain pores look mildly dull; stone vein edges slightly polished.
  const delta=finish==="oak"||finish==="walnut"?
    (.5-height)*.24:finish==="marble"?(height-.5)*.22:
    (height-.5)*.07;
  return Math.max(.12,Math.min(.97,base+delta));
}

export function makeFinishMaterial(finish:CabinetFinish,quality:RenderQuality,role:FaceRole="front"):THREE.MeshStandardMaterial {
  const size=textureSize(quality);
  const rgba=new Uint8Array(size*size*4);
  const heightmap=new Uint8Array(size*size*4);
  const normalmap=quality==="high"?new Uint8Array(size*size*4):null;
  const roughmap=quality==="high"?new Uint8Array(size*size*4):null;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sample=sampleFinish(finish,x/(size-1),y/(size-1));
    const i=(y*size+x)*4;
    rgba[i]=sample.r;rgba[i+1]=sample.g;rgba[i+2]=sample.b;rgba[i+3]=255;
    const h=byte(sample.height*255);
    heightmap[i]=h;heightmap[i+1]=h;heightmap[i+2]=h;heightmap[i+3]=255;
    if(roughmap){
      const rough=byte(roughnessForFinish(finish,sample.height)*255);
      roughmap.set([rough,rough,rough,255],i);
    }
  }
  // Derive high-tier normals from the already-computed height buffer.
  // Avoid four extra expensive procedural noise evaluations per pixel (especially
  // when a user rapidly changes finishes on a mid-range Android phone).
  if(normalmap){
    const strength=finish==="marble"?.92:finish==="oak"||finish==="walnut"?1.23:.24;
    const value=(x:number,y:number)=>heightmap[(Math.max(0,Math.min(size-1,y))*size+
      Math.max(0,Math.min(size-1,x)))*4]/255;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const index=(y*size+x)*4;
      const normal=normalFromHeight(value(x-1,y),value(x+1,y),
        value(x,y+1),value(x,y-1),strength);
      normalmap.set([normal[0],normal[1],normal[2],255],index);
    }
  }
  const mat=new THREE.MeshStandardMaterial({
    color:0xffffff,
    map:makeTexture(rgba,size,true),
    bumpMap:quality==="high"?makeTexture(heightmap,size,false):null,
    bumpScale:finish==="marble"?.005:finish==="oak"||finish==="walnut"?.015:.003,
    normalMap:normalmap?makeTexture(normalmap,size,false):null,
    normalScale:new THREE.Vector2(.35,.35),
    roughnessMap:roughmap?makeTexture(roughmap,size,false):null,
    roughness:quality==="high"?.93:
      Math.min(.97,FINISH_SPECS[finish].roughness+(role==="body"?.08:0)),
    metalness:FINISH_SPECS[finish].metalness
  });
  mat.name="AQUAFORM "+finish+" ("+role+")";
  return mat;
}
export function approximateTextureBytes(quality:RenderQuality,withBump=true):number{
  // RGBA uncompressed estimate with 4/3 mip overhead per texture.
  return Math.ceil(textureSize(quality)**2*4*(withBump?2:1)*4/3);
}
