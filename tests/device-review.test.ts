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
