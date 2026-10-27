import {describe,it,expect} from "vitest";
import {frameIntervalV25} from "../src/scene/framePacingV25";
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
