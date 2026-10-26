import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {makeCabinetDoor,makeGlassAccents,LocalFrameMeter} from "../src/scene/premiumDetails";
import {disposeTree} from "../src/scene/meshFactory";

describe("Visual V5 premium dressing & local performance budgets",()=>{
  it("adds plausible furniture relief without loading any remote model",()=>{
    const material=new THREE.MeshStandardMaterial({color:0x7f7563});
    const balanced=makeCabinetDoor(1.35,1.47,material,"balanced");
    const immersive=makeCabinetDoor(1.35,1.47,material,"high");
    expect(balanced.children.length).toBe(2);
    expect(immersive.children.length).toBe(3);
    expect(immersive.name).toMatch(/bevelled door concept/i);
    expect(immersive.children.every(child=>child instanceof THREE.Mesh)).toBe(true);
    const geometry=(immersive.children[0] as THREE.Mesh).geometry;
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.x).toBeGreaterThan(.5);
    expect(geometry.boundingBox!.min.y).toBeLessThan(-.7);
    disposeTree(balanced);disposeTree(immersive);material.dispose();
  });
  it("offers reduced glass glints for balanced mobile rendering",()=>{
    const low=makeGlassAccents("balanced"),high=makeGlassAccents("high");
    expect(low.children.length).toBe(2);
    expect(high.children.length).toBe(3);
    const mat=(low.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(mat.depthWrite).toBe(false);
    expect(mat.opacity).toBeLessThan(.07);
    expect(((high.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity)
      .toBeGreaterThan(mat.opacity);
    disposeTree(low);disposeTree(high);
  });
  it("measures only on-screen local frames, resets for background pauses",()=>{
    const meter=new LocalFrameMeter(1000);
    expect(meter.sample(1000,true,"balanced",9,120)).toBe(null);
    for(let t=1032;t<2000;t+=32)meter.sample(t,true,"balanced",11,1450);
    const report=meter.sample(2001,true,"balanced",11,1450);
    expect(report?.fps).toBeGreaterThanOrEqual(28);
    expect(report?.fps).toBeLessThanOrEqual(34);
    expect(report?.drawCalls).toBe(11);
    expect(report?.triangles).toBe(1450);
    expect(report?.quality).toBe("balanced");
    expect(meter.sample(2500,false,"balanced",1,1)).toBe(null);
    expect(meter.sample(5000,true,"high",99,99)).toBe(null);
    expect(meter.sample(13000,true,"high",99,99)).toBe(null);
  });
});
