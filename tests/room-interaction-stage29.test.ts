import {describe,it,expect} from "vitest";
import {boundedOverlay,moveOverlay,resizeOverlay,arrowOverlay} from "../src/ai/roomInteractionV29";

describe("Stage29 photo-relative overlay editor",()=>{
 it("moves the mock-up without changing input or escaping picture",()=>{
  const r={x:.3,y:.4,width:.36,height:.28};
  expect(moveOverlay(r,.1,-.2)).toMatchObject({x:.4,y:.2});
  expect(moveOverlay(r,-10,10)).toMatchObject({x:0,y:.72});
  expect(r.x).toBe(.3);
 });
 it("scales while maintaining centre and bounded dimensions",()=>{
  const r={x:.3,y:.4,width:.36,height:.28};
  const after=resizeOverlay(r,.5,1.7);
  expect(after.width).toBe(.5);
  expect(after.x+after.width/2).toBeCloseTo(r.x+r.width/2);
  const max=resizeOverlay(r,2,1);
  expect(max.width).toBe(.7);
  expect(max.height).toBe(.59);
  expect(max.x+max.width).toBeLessThanOrEqual(1);
 });
 it("supports arrow keys and rejects invalid values",()=>{
  const r={x:.3,y:.4,width:.36,height:.28};
  expect(arrowOverlay(r,"ArrowUp")).toEqual(moveOverlay(r,0,-.015));
  expect(arrowOverlay(r,"ArrowRight",true)).toEqual(moveOverlay(r,.05,0));
  expect(arrowOverlay(r,"Escape")).toBeNull();
  expect(()=>boundedOverlay({...r,width:0})).toThrow();
  expect(()=>resizeOverlay(r,NaN,2)).toThrow();
 });
});
