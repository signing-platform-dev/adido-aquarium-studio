import {describe,it,expect} from "vitest";
import {AdaptivePixelBudget} from "../src/scene/adaptivePixelBudget";
import {swimPose} from "../src/scene/swimPose";

describe("Visual V12 private adaptive rendering budgets",()=>{
  it("waits for persistent slow frames before lowering pixel resolution",()=>{
    const budget=new AdaptivePixelBudget();
    budget.reset("balanced");
    expect(budget.scale).toBe(1);
    expect(budget.observe(3,2400)).toBe(false);
    expect(budget.observe(3,4700)).toBe(true);
    expect(budget.scale).toBe(.83);
    expect(budget.observe(2,7000)).toBe(false);
    expect(budget.observe(2,9500)).toBe(false);
    expect(budget.observe(2,12800)).toBe(true);
    expect(budget.scale).toBe(.69);
    expect(budget.observe(1,18000)).toBe(false);
    expect(budget.scale).toBe(.69);
  });
  it("resets on a user quality selection and never exceeds the quality DPR cap",()=>{
    const budget=new AdaptivePixelBudget();
    budget.reset("balanced");
    expect(budget.devicePixelRatio(4)).toBe(1.08);
    budget.observe(5,2300);budget.observe(5,4800);
    expect(budget.devicePixelRatio(4)).toBeCloseTo(1.08*.83,4);
    budget.reset("high");
    expect(budget.scale).toBe(1);
    expect(budget.devicePixelRatio(4)).toBe(1.55);
    expect(budget.devicePixelRatio(1)).toBe(1);
    expect(budget.devicePixelRatio(NaN)).toBe(1);
  });
  it("ignores background, invalid readings, and singular slow samples",()=>{
    const budget=new AdaptivePixelBudget();
    budget.reset("balanced");
    budget.observe(3,2200);
    expect(budget.observe(3,4500,false)).toBe(false);
    expect(budget.observe(NaN,7000)).toBe(false);
    expect(budget.observe(40,9000)).toBe(false);
    expect(budget.observe(4,11200)).toBe(false);
    expect(budget.scale).toBe(1);
    expect(budget.observe(4,13400)).toBe(true);
  });
});

describe("Visual V12 restrained and deterministic fish paths",()=>{
  const fish={id:"fish-A7",x:1,z:-1,rotationY:1.3};
  it("varies poses over time, respects tank walls and has stable identities",()=>{
    const a=swimPose(fish,5.4),b=swimPose(fish,5.4),c=swimPose(fish,7.1);
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);
    expect(a.x).toBeLessThanOrEqual(1.8);
    expect(a.z).toBeGreaterThanOrEqual(-.69);
    expect(Math.abs(a.tailYaw)).toBeLessThanOrEqual(.26);
    expect(Math.abs(a.roll)).toBeLessThanOrEqual(.025);
    const different=swimPose({...fish,id:"fish-B8"},5.4);
    expect(different).not.toEqual(a);
  });
  it("stops animation for reduced-motion settings without changing design state",()=>{
    const original=JSON.stringify(fish),stopped=swimPose(fish,99,true);
    expect(stopped).toMatchObject({x:1.8,z:-.69,y:1.12,rotationY:1.3,roll:0,tailYaw:0});
    expect(swimPose(fish,NaN)).toEqual(stopped);
    expect(JSON.stringify(fish)).toBe(original);
  });
});
