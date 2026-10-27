import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {studioLightProfile} from "../src/scene/studioLightingV24";
import {depthHazePixel,depthHazeDimensions,makeDepthHaze} from "../src/scene/depthHazeV24";
import {makeOpticalStudio} from "../src/scene/opticalStudio";
import {disposeTree} from "../src/scene/meshFactory";

describe("Stage 24: premium local optical realism without supplier files",()=>{
  it("gives each mood different bounded light and scales with selected brightness",()=>{
    const natural=studioLightProfile("natural",25,"balanced");
    const brighter=studioLightProfile("natural",100,"high");
    const evening=studioLightProfile("evening",70,"high");
    const marine=studioLightProfile("marine",70,"high");
    expect(brighter.tankAccent).toBeGreaterThan(natural.tankAccent);
    expect(brighter.key).toBeGreaterThan(natural.key);
    expect(brighter.exposure).toBeGreaterThan(natural.exposure);
    expect(evening.tankTint).not.toBe(marine.tankTint);
    for(const profile of [natural,brighter,evening,marine]){
      for(const k of ["hemisphere","key","fill","tankAccent","exposure"] as const)
        expect(Number.isFinite(profile[k])&&profile[k]>0&&profile[k]<20).toBe(true);
    }
  });
  it("rejects invalid mood, brightness and quality",()=>{
    for(const light of [NaN,Infinity,0,101,-5])
      expect(()=>studioLightProfile("natural",light,"high")).toThrow();
    expect(()=>studioLightProfile("off" as never,70,"balanced")).toThrow();
    expect(()=>studioLightProfile("natural",70,"unknown" as never)).toThrow();
  });
  it("uses deterministic small textures and transparent feathers",()=>{
    expect(depthHazeDimensions("balanced")).toEqual({width:64,height:48});
    expect(depthHazeDimensions("high")).toEqual({width:128,height:96});
    const upper=depthHazePixel(.45,.72,"natural");
    const lower=depthHazePixel(.45,0,"natural");
    expect(upper).toEqual(depthHazePixel(.45,.72,"natural"));
    expect(upper[3]).toBeGreaterThan(lower[3]);
    expect(depthHazePixel(.45,.72,"marine")).not.toEqual(upper);
    expect(upper.every(x=>Number.isInteger(x)&&x>=0&&x<=255)).toBe(true);
    for(const v of [-.1,1.1,NaN,Infinity])
      expect(()=>depthHazePixel(v,.5,"natural")).toThrow();
  });
  it("creates one disposably owned 3D haze mesh with no URL/asset fetch",()=>{
    const haze=makeDepthHaze("high","natural");
    expect(haze.name).toBe("local-optical-depth-haze");
    const mat=haze.material as THREE.MeshBasicMaterial;
    expect(mat.transparent).toBe(true);
    expect((mat.map!.image as {width:number}).width).toBe(128);
    const scene=makeOpticalStudio("balanced","evening");
    expect(scene.children.filter(x=>x.name==="local-optical-depth-haze")).toHaveLength(1);
    disposeTree(haze);disposeTree(scene);
  });
});
