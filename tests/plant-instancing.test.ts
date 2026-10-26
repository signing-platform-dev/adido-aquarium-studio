import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {makeAssetMesh,disposeTree} from "../src/scene/meshFactory";

describe("Visual V5 instanced plant draw budgets",()=>{
  it.each([
    ["grass",24],["fern",14],["anubias",10]
  ] as const)("uses three instanced draws for %s's %i stems, not one draw per leaf", (species,count)=>{
    const g=makeAssetMesh(species);
    const meshes:THREE.InstancedMesh[]=g.children.filter(
      (x):x is THREE.InstancedMesh=>x instanceof THREE.InstancedMesh
    );
    expect(meshes).toHaveLength(3);
    expect(meshes[0].count).toBe(count);
    expect(meshes[1].count+meshes[2].count).toBe(count);
    expect(meshes.every(m=>m.boundingSphere!==null)).toBe(true);
    expect(g.name).toMatch(/instanced aquatic foliage/);
    disposeTree(g);
  });
  it("preserves a raycastable parent group for existing drag-and-select workflow",()=>{
    const g=makeAssetMesh("anubias");
    const leaf=g.children[1] as THREE.InstancedMesh;
    const mat=new THREE.Matrix4();
    leaf.getMatrixAt(0,mat);
    expect(mat.elements.every(Number.isFinite)).toBe(true);
    expect(g.children.every(c=>c instanceof THREE.Mesh)).toBe(true);
    disposeTree(g);
  });
});
