import {describe,it,expect} from "vitest";
import {DeviceReviewSession} from "../src/scene/deviceReview";
import type {FrameReading} from "../src/scene/premiumDetails";
const sample=(fps:number,quality:FrameReading["quality"]="balanced"):FrameReading=>({
 fps,quality,drawCalls:88+Math.round(fps/10),triangles:14100
});
describe("Visual V6 opt-in, privacy-preserving physical-device check",()=>{
 it("does not record anything until explicitly started and aggregates in memory",()=>{
   const check=new DeviceReviewSession(4);
   expect(check.push(sample(32),2000)).toBeNull();
   check.start("balanced",1000);
   expect(check.active).toBe(true);
   expect(check.push(sample(40),2000)).toEqual({type:"progress",sample:1,total:4});
   check.push(sample(24),4000);
   check.push(sample(30),6000);
   const r=check.push(sample(20),8000);
   expect(r?.type).toBe("complete");
   if(!r||r.type!=="complete")throw Error("Expected summary");
   expect(r.medianFps).toBe(27);
   expect(r.lowestFps).toBe(20);
   expect(r.peakDrawCalls).toBe(92);
   expect(r.peakTriangles).toBe(14100);
   expect(r.samples).toBe(4);
   expect(r.message).toMatch(/physical phones/);
   expect(check.active).toBe(false);
   expect(check.push(sample(34),8500)).toBeNull();
 });
 it("cancels on hidden-tab pauses, quality switch and invalid constructor limits",()=>{
   const check=new DeviceReviewSession(3);
   check.start("high",1000);
   expect(check.push(sample(25,"balanced"),2500)?.type).toBe("cancelled");
   expect(check.active).toBe(false);
   check.start("balanced",1000);
   expect(check.push(sample(30),40000)?.type).toBe("cancelled");
   check.start("balanced",1000);
   check.cancel();
   expect(check.push(sample(31),1200)).toBeNull();
   expect(()=>new DeviceReviewSession(0)).toThrow(/sample count/);
   expect(()=>new DeviceReviewSession(21)).toThrow(/sample count/);
 });
});

describe("Post-37 physical-device QA: corrupt samples fail closed",()=>{
 it("discards a reading with invalid counters, FPS or adaptive resolution",()=>{
   const valid=sample(24);
   const invalid:FrameReading[]=[
     {...valid,fps:Number.NaN},
     {...valid,fps:-1},
     {...valid,drawCalls:Number.POSITIVE_INFINITY},
     {...valid,drawCalls:1.5},
     {...valid,triangles:-1},
     {...valid,triangles:Number.NaN},
     {...valid,renderScale:0},
     {...valid,renderScale:1.1},
     {...valid,renderScale:Number.NaN}
   ];
   for(const reading of invalid){
     const check=new DeviceReviewSession(2);
     check.start("balanced",1000);
     expect(check.push(valid,1500)?.type).toBe("progress");
     const result=check.push(reading,1700);
     expect(result?.type).toBe("cancelled");
     expect(check.active).toBe(false);
     expect(check.push(valid,1800)).toBeNull();
   }
 });
 it("rejects a corrupted clock, keeping no invalid report",()=>{
   const check=new DeviceReviewSession(2);
   expect(()=>check.start("balanced",Number.NaN)).toThrow();
   expect(()=>check.start("other" as FrameReading["quality"],1000)).toThrow();
   check.start("balanced",1000);
   expect(check.push(sample(24),Number.NaN)?.type).toBe("cancelled");
   expect(check.active).toBe(false);
   check.start("balanced",1000);
   expect(check.push(sample(24),999)?.type).toBe("cancelled");
   expect(check.active).toBe(false);
 });
});
