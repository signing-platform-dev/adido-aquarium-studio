import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {makeAssetMesh,disposeTree} from "../src/scene/meshFactory";
import {makeRiverbedStones,riverbedStone,sedimentPixel,setRiverbedQuality} from "../src/scene/riverbedRealism";
import {renderProfile} from "../src/scene/quality";
describe("Stage 16/V11 riverbed realism without proprietary texture scans",()=>{
  it("keeps sediment pixels deterministic, with bounded colour and alpha",()=>{
    const p=sedimentPixel(13,49);
    expect(p).toEqual(sedimentPixel(13,49));
    expect(p).not.toEqual(sedimentPixel(39,132));
    expect(p[3]).toBe(255);
    for(let y=0;y<192;y+=13)for(let x=0;x<192;x+=11)
      for(const c of sedimentPixel(x,y))expect(c).toBeGreaterThanOrEqual(0);
  });
  it("uses stable colour-varied pebbles within the physical tank footprint",()=>{
    const colors=new Set<number>();
    for(let i=0;i<renderProfile("high").pebbles;i++){
      const one=riverbedStone(i);
      expect(one).toEqual(riverbedStone(i));
      expect(Math.abs(one.x)).toBeLessThan(2.13);
      expect(Math.abs(one.z)).toBeLessThan(.86);
      expect(one.y).toBeGreaterThanOrEqual(.302);
      colors.add(one.color);
    }
    expect(colors.size).toBeGreaterThanOrEqual(4);
    expect(()=>riverbedStone(-1)).toThrow();
    expect(()=>riverbedStone(renderProfile("high").pebbles)).toThrow();
  });
  it("needs one instanced draw only; quality switching does not modify any stone matrix",()=>{
    const mesh=makeRiverbedStones();
    expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(mesh.count).toBe(renderProfile("balanced").pebbles);
    expect(mesh.instanceColor).not.toBeNull();
    const before=new THREE.Matrix4(),after=new THREE.Matrix4(),color=new THREE.Color();
    mesh.getMatrixAt(20,before);
    mesh.getColorAt(20,color);
    expect(color.getHex()).not.toBe(0xffffff);
    setRiverbedQuality(mesh,"high");
    expect(mesh.count).toBe(renderProfile("high").pebbles);
    mesh.getMatrixAt(20,after);
    expect(after.equals(before)).toBe(true);
    setRiverbedQuality(mesh,"balanced");
    expect(mesh.count).toBe(renderProfile("balanced").pebbles);
    disposeTree(mesh);
  });
  it("adds a vein-to-edge shade gradient to all plant leaves with no new draw calls",()=>{
    for(const species of ["grass","fern","anubias"] as const){
      const group=makeAssetMesh(species);
      expect(group.children).toHaveLength(3);
      const [stems,foliage,dark]=group.children as THREE.InstancedMesh[];
      expect(stems.count).toBeGreaterThan(0);
      const geom=foliage.geometry;
      const pos=geom.getAttribute("position"),col=geom.getAttribute("color");
      expect(col.count).toBe(pos.count);
      expect((foliage.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
      expect((dark.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
      expect(col.getX(1)).toBeGreaterThan(col.getX(0));
      const all=[...Array(col.count)].map((_,j)=>col.getX(j));
      expect(Math.min(...all)).toBeGreaterThan(.55);
      expect(Math.max(...all)).toBeLessThanOrEqual(1);
      disposeTree(group);
    }
  });
});
