import {describe,expect,it} from "vitest";
import {makeFishBodyGeometry} from "../src/scene/meshFactory";
describe("Visual V3 curved fish geometry",()=>{
 it("generates finite organic loft vertices, normals and colour attributes",()=>{
  const geo=makeFishBodyGeometry(),p=geo.getAttribute("position");
  const normal=geo.getAttribute("normal"),colour=geo.getAttribute("color");
  expect(p.count).toBeGreaterThan(280);
  expect(normal.count).toBe(p.count);expect(colour.count).toBe(p.count);
  expect(geo.index!.count).toBeGreaterThan(600);
  let min=Infinity,max=-Infinity;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i);min=Math.min(min,x);max=Math.max(max,x);
   for(const n of [x,p.getY(i),p.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i)])
    expect(Number.isFinite(n)).toBe(true);
  }
  expect(min).toBeLessThan(-.35);expect(max).toBeGreaterThan(.35);
  geo.dispose();
 });
});
