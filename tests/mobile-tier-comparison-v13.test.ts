import {describe,expect,it} from "vitest";
import {MobileTierComparison} from "../src/scene/mobileTierComparison";
import {DeviceReviewSession} from "../src/scene/deviceReview";
import type {DeviceCheckResult} from "../src/scene/deviceReview";

const result=(quality:"balanced"|"high",fps:number,minimumRenderScale=1):DeviceCheckResult=>({
  type:"complete",samples:6,quality,medianFps:fps,lowestFps:Math.max(0,fps-6),
  peakDrawCalls:132,peakTriangles:20000,minimumRenderScale,
  message:"A secret or device name that must NEVER be exported"
});
describe("Visual V13 local-only comparative mobile QA",()=>{
  it("keeps two modes in memory and emits only anonymous aggregates",()=>{
    const q=new MobileTierComparison();
    expect(q.complete).toBe(false);
    q.add(result("balanced",29,.83),'aquarium with private notes');
    expect(q.complete).toBe(false);
    expect(q.status()).toContain("Switch to Immersive");
    q.add(result("high",17,.69),'aquarium with private notes');
    expect(q.complete).toBe(true);
    const s=q.snapshot();
    expect(s.balanced?.medianFps).toBe(29);
    expect(s.high?.minimumRenderScale).toBe(.69);
    const t=q.toText();
    expect(t).toContain("Balanced measured 12 more median FPS");
    expect(t).toContain("Adaptive resolution");
    expect(t).not.toContain("aquarium with private notes");
    expect(t).not.toContain("A secret or device name");
    expect(t).not.toContain("userAgent");
    q.reset();
    expect(q.snapshot().balanced).toBeNull();
  });
  it("clears stale mode evidence when design changes so comparison stays honest",()=>{
    const q=new MobileTierComparison();
    q.add(result("balanced",26),'A');
    q.add(result("high",21),'B');
    expect(q.complete).toBe(false);
    expect(q.snapshot().balanced).toBeNull();
    expect(q.snapshot().high?.medianFps).toBe(21);
  });
  it("does not accept NaN, oversized, invalid tiers or corrupted resolution",()=>{
    const q=new MobileTierComparison();
    expect(()=>q.add({...result("balanced",30),medianFps:NaN},"A")).toThrow();
    expect(()=>q.add(result("high",15,0),"A")).toThrow();
    expect(()=>q.add({...result("high",15),samples:21},"A")).toThrow();
    expect(()=>q.add(result("high",15),"")).toThrow();
  });
  it("device session records true minimum adaptive resolution, without copying messages",()=>{
    const session=new DeviceReviewSession(3);
    session.start("balanced",1000);
    session.push({fps:25,quality:"balanced",drawCalls:100,triangles:12000,renderScale:1},2500);
    session.push({fps:23,quality:"balanced",drawCalls:100,triangles:12000,renderScale:.83},4800);
    const final=session.push({fps:18,quality:"balanced",drawCalls:100,triangles:12000,renderScale:.69},7200);
    expect(final?.type).toBe("complete");
    if(final?.type==="complete")expect(final.minimumRenderScale).toBe(.69);
  });
});
