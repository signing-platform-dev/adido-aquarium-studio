import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {makeGlassDetailing,glassDetailBudget} from "../src/scene/glassDetailing";
import {disposeTree} from "../src/scene/meshFactory";

describe("Stage 15 premium glass joinery (concept only)",()=>{
  it("uses a strict six-mesh mobile budget and twelve-mesh immersive budget",()=>{
    const mobile=makeGlassDetailing("balanced","natural");
    const high=makeGlassDetailing("high","marine");
    expect(mobile.children).toHaveLength(6);
    expect(high.children).toHaveLength(12);
    expect(glassDetailBudget("balanced").rimOpacity).toBe(0);
    expect(glassDetailBudget("high").visibleWaterlineOpacity)
      .toBeGreaterThan(glassDetailBudget("balanced").visibleWaterlineOpacity);
    expect(mobile.name).toMatch(/illustrated glass/);
    disposeTree(mobile);disposeTree(high);
  });
  it("uses non-depth-writing, bounded geometry and optical seals, not new real assets",()=>{
    for(const q of ["balanced","high"] as const){
      const g=makeGlassDetailing(q,"evening");
      g.updateMatrixWorld(true);
      for(const mesh of g.children){
        expect(mesh).toBeInstanceOf(THREE.Mesh);
        const m=mesh as THREE.Mesh;
        expect(m.material).toBeInstanceOf(THREE.Material);
        expect((m.material as THREE.Material).depthWrite).toBe(false);
        m.geometry.computeBoundingBox();
        const bbox=m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
        expect(bbox.min.x).toBeGreaterThan(-2.4);
        expect(bbox.max.x).toBeLessThan(2.4);
        expect(bbox.min.y).toBeGreaterThan(0);
        expect(bbox.max.y).toBeLessThan(2.65);
        expect(bbox.min.z).toBeGreaterThan(-1.02);
        expect(bbox.max.z).toBeLessThan(1.02);
      }
      expect(g.children.filter(x=>x.name==="vertical-silicone-edge")).toHaveLength(4);
      expect(g.children.filter(x=>x.name==="horizontal-waterline-meniscus")).toHaveLength(2);
      disposeTree(g);
    }
  });
  it("maintains distinct deterministic colour treatments by lighting mood",()=>{
    const natural=makeGlassDetailing("balanced","natural");
    const marine=makeGlassDetailing("balanced","marine");
    const a=(natural.children[4] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    const b=(marine.children[4] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    expect(a.color.getHex()).not.toBe(b.color.getHex());
    expect(natural.children.map(x=>x.name)).toEqual(marine.children.map(x=>x.name));
    expect(a.map).toBeNull();
    disposeTree(natural);disposeTree(marine);
  });
});
