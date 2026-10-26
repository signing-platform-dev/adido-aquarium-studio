import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {makeAssetMesh,disposeTree} from "../src/scene/meshFactory";
describe("Visual V7 illustrative fish fidelity and resource ownership",()=>{
  it.each(["goldfish","bluefish"] as const)("draws %s curved fins without sphere-shaped blobs",id=>{
    const fish=makeAssetMesh(id);
    const dorsal=fish.getObjectByName("dorsal-fin") as THREE.Mesh|undefined;
    const pelvic=fish.getObjectByName("pelvic-fin") as THREE.Mesh|undefined;
    const gills=fish.getObjectByName("subtle-gill-rays") as THREE.LineSegments|undefined;
    const tail=fish.getObjectByName("tail") as THREE.Mesh|undefined;
    expect(dorsal?.geometry).toBeInstanceOf(THREE.ShapeGeometry);
    expect(pelvic?.geometry).toBeInstanceOf(THREE.ShapeGeometry);
    expect(gills).toBeInstanceOf(THREE.LineSegments);
    expect((gills?.geometry.getAttribute("position") as THREE.BufferAttribute).count).toBe(28);
    expect(tail).toBeTruthy();
    // Animating the caudal fin remains possible through the existing named object.
    tail!.rotation.y=.2;expect(tail!.rotation.y).toBeCloseTo(.2);
    disposeTree(fish);
  });
  it("releases line-only GPU resources and shared materials through subtree disposal",()=>{
    const group=new THREE.Group();
    const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),
      new THREE.Vector3(.5,0,0)]);
    const material=new THREE.LineBasicMaterial();
    const line=new THREE.LineSegments(geometry,material);
    group.add(line);
    let geometryDisposed=false,materialDisposed=false;
    geometry.addEventListener("dispose",()=>{geometryDisposed=true});
    material.addEventListener("dispose",()=>{materialDisposed=true});
    disposeTree(group);
    expect(geometryDisposed).toBe(true);
    expect(materialDisposed).toBe(true);
  });
});
