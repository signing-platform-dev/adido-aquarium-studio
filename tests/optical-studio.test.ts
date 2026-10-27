import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {backdropPixel,backdropSize,makeBackdropTexture,makeOpticalStudio,studioFrame} from "../src/scene/opticalStudio";
import {disposeTree} from "../src/scene/meshFactory";
describe("Visual V6 photographic-direction approximation, no external photos",()=>{
  it("paints reproducible, bounded gradient for natural, evening and marine",()=>{
    const palettes=["natural","evening","marine"] as const;
    for(const mood of palettes){
      const light=backdropPixel(.5,0,mood);
      const deep=backdropPixel(.5,1,mood);
      expect(light).toEqual(backdropPixel(.5,0,mood));
      expect(light.every(v=>v>=0&&v<=255)).toBe(true);
      expect(light[3]).toBe(255);
      expect(light[0]+light[1]+light[2]).toBeGreaterThan(deep[0]+deep[1]+deep[2]);
    }
    expect(backdropPixel(.5,.6,"natural")).not.toEqual(backdropPixel(.5,.6,"marine"));
    expect(backdropPixel(-3,5,"evening")).toEqual(backdropPixel(0,1,"evening"));
  });
  it("uses bounded procedural textures without fetching third-party assets",()=>{
    expect(backdropSize("balanced")).toBe(128);
    expect(backdropSize("high")).toBe(256);
    const tex=makeBackdropTexture("balanced","natural");
    expect((tex.image as {width:number}).width).toBe(128);
    expect(tex.colorSpace).toBe(THREE.SRGBColorSpace);
    tex.dispose();
    const a=makeOpticalStudio("balanced","evening");
    const b=makeOpticalStudio("high","marine");
    expect(a.children.map(x=>x.name)).toEqual(["aquatic-backdrop","local-optical-depth-haze","concealed-led-simulation","waterline-gleam"]);
    expect(b.children).toHaveLength(4);
    const material=(a.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(material.map).not.toBeNull();
    disposeTree(a);disposeTree(b);
  });
  it("fits wide media-wall families farther back and keeps mobile portrait in view",()=>{
    const mobile=studioFrame(.79,"statement",1,1,"orbit");
    const desktop=studioFrame(1.8,"statement",1,1,"orbit");
    const wide=studioFrame(.79,"integrated",1.9,.7,"orbit");
    expect(mobile.distance).toBeGreaterThan(desktop.distance);
    expect(wide.distance).toBeGreaterThan(mobile.distance);
    expect(wide.target[1]).toBeGreaterThan(mobile.target[1]);
    const top=studioFrame(1,"statement",1,1,"top");
    expect(top.position[1]).toBeGreaterThan(top.position[2]);
    const front=studioFrame(1,"statement",1,1,"front");
    expect(Math.abs(front.position[0])).toBeLessThan(.1);
    expect(front.position[2]).toBeGreaterThan(front.position[1]);
    for(const fr of [mobile,desktop,wide,top,front,studioFrame(0/0,"compact",1,.9,"orbit")]){
      expect(fr.position.every(Number.isFinite)).toBe(true);
      expect(fr.target.every(Number.isFinite)).toBe(true);
      expect(fr.distance).toBeGreaterThan(5);
      expect(fr.distance).toBeLessThanOrEqual(30);
    }
  });
});
