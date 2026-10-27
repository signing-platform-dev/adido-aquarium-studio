import * as THREE from "three";
import type {RenderQuality} from "./AquariumAtmosphere";
import {renderProfile} from "./quality";

/**
 * Deterministic procedural aquarium substrate — artist's impression only.
 * No imported photo, GLB, private room media or measured aquarium soil claims.
 *
 * All stones are one WebGL instanced draw, with warm/cool rock colour variation.
 * Balanced mode renders fewer copies of the same fixed positions.
 */
const MAX_STONES=renderProfile("high").pebbles;
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
function hash(x:number,y:number,seed=283):number {
  const n=Math.sin((x+seed)*127.1+(y+seed)*311.7)*43758.5453;
  return n-Math.floor(n);
}
const smooth=(t:number)=>t*t*(3-2*t);
function noise(x:number,y:number,seed:number):number {
  const ix=Math.floor(x),iy=Math.floor(y);
  const fx=smooth(x-ix),fy=smooth(y-iy);
  const a=hash(ix,iy,seed)*(1-fx)+hash(ix+1,iy,seed)*fx;
  const b=hash(ix,iy+1,seed)*(1-fx)+hash(ix+1,iy+1,seed)*fx;
  return a*(1-fy)+b*fy;
}
export type SandRGBA=readonly [number,number,number,255];

/** Low-contrast, repeatable local pixel field, no runtime camera/texture download. */
export function sedimentPixel(x:number,y:number,size=192):SandRGBA {
  const u=clamp(x/Math.max(1,size-1)),v=clamp(y/Math.max(1,size-1));
  const broad=noise(u*7.2,v*7.2,17)-.5;
  const mottled=noise(u*31,v*29,41)-.5;
  const granular=hash(x,y,23)-.5;
  const offset=broad*22+mottled*13+granular*11;
  const tone=[204,187,154].map((value,i)=>Math.round(clamp(
    value+offset*(i===0?1:i===1?.88:.73),0,255)));
  return [tone[0],tone[1],tone[2],255];
}
export interface RiverbedStone {
  x:number;y:number;z:number;
  scale:number;tilt:number;azimuth:number;color:number;
}
/** Fixed layout stays stable when switching quality: no design changes or jumps. */
export function riverbedStone(index:number):RiverbedStone {
  if(!Number.isInteger(index)||index<0||index>=MAX_STONES)
    throw new RangeError("Stone index out of renderer quality budget");
  const x=(hash(index,3,71)-.5)*4.19;
  const z=(hash(index,8,119)-.5)*1.69;
  const scale=.48+hash(index,5,39)*1.42;
  const palette=[0xa4a092,0xb5a58d,0x777e7a,0xbaa98e,0x8c9288,0xbcb3a5] as const;
  return {
    x,y:.302+scale*.008,z,scale,
    tilt:(hash(index,11,83)-.5)*.54,
    azimuth:hash(index,13,17)*Math.PI*2,
    color:palette[Math.floor(hash(index,9,103)*palette.length)]
  };
}
export function makeRiverbedStones():THREE.InstancedMesh {
  const geometry=new THREE.IcosahedronGeometry(.035,0);
  const material=new THREE.MeshStandardMaterial({
    color:0xffffff,roughness:.97,metalness:0,flatShading:true
  });
  const mesh=new THREE.InstancedMesh(geometry,material,MAX_STONES);
  mesh.name="local procedural riverbed pebbles";
  mesh.castShadow=false;mesh.receiveShadow=true;
  const transform=new THREE.Object3D();
  const colour=new THREE.Color();
  for(let i=0;i<MAX_STONES;i++){
    const stone=riverbedStone(i);
    transform.position.set(stone.x,stone.y,stone.z);
    transform.rotation.set(stone.tilt,stone.azimuth,stone.tilt*.36);
    transform.scale.set(stone.scale,stone.scale*.48,stone.scale*.89);
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
    mesh.setColorAt(i,colour.setHex(stone.color));
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.count=renderProfile("balanced").pebbles;
  mesh.computeBoundingSphere();
  return mesh;
}
/** Future renderer tier changes only adjust count, never reallocate or recolour stones. */
export function setRiverbedQuality(mesh:THREE.InstancedMesh,quality:RenderQuality):void {
  mesh.count=renderProfile(quality).pebbles;
}
