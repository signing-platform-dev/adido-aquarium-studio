import {describe,it,expect} from "vitest";
import {frameIntervalV25,renderedFrameDeltaSeconds} from "../src/scene/framePacingV25";
describe("Stage25 voluntary mobile GPU pacing",()=>{
  it("retains low-power idle Balanced and responsive active touch",()=>{
    expect(frameIntervalV25("balanced",false,false)).toBe(33);
    expect(frameIntervalV25("balanced",true,false)).toBe(16);
    expect(frameIntervalV25("high",false,false)).toBe(16);
  });
  it("respects reduced-motion priority even during gestures",()=>{
    expect(frameIntervalV25("balanced",false,true)).toBe(50);
    expect(frameIntervalV25("high",true,true)).toBe(33);
  });
  it("fails closed on unsupported quality",()=>{
    expect(()=>frameIntervalV25("ultra" as never,false,false)).toThrow();
  });
});

describe("Stage 39: animation delta follows rendered frames rather than RAF callbacks",()=>{
  it("preserves natural motion with Balanced at roughly 30 rendered FPS",()=>{
    expect(renderedFrameDeltaSeconds(1033,1000)).toBeCloseTo(.033,6);
    expect(renderedFrameDeltaSeconds(1016,1000)).toBeCloseTo(.016,6);
    expect(renderedFrameDeltaSeconds(1050,1000)).toBeCloseTo(.05,6);
  });
  it("does not fast-forward after a hidden-tab gap",()=>{
    expect(renderedFrameDeltaSeconds(14000,1000)).toBe(.05);
    expect(renderedFrameDeltaSeconds(1000,0)).toBe(0);
  });
  it("fails closed on malformed, reversed or duplicate frame timestamps",()=>{
    for(const [now,prev] of [[NaN,1000],[Infinity,1000],[2000,NaN],[1000,1000],[999,1000],[-1,1000],[1000,-1]]){
      expect(renderedFrameDeltaSeconds(now,prev)).toBe(0);
    }
  });
});
