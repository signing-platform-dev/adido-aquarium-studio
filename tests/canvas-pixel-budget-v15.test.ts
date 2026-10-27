import {describe,it,expect} from "vitest";
import {boundedCanvasPixelRatio,FRAMEBUFFER_PIXEL_LIMIT,estimatedDrawingBufferPixels} from "../src/scene/canvasPixelBudget";

describe("Stage 20 / Visual V15 bounded WebGL canvas workload",()=>{
  it("does not reduce small ordinary canvases below the selected tier",()=>{
    expect(boundedCanvasPixelRatio(400,600,3,"balanced")).toBe(1.08);
    expect(boundedCanvasPixelRatio(400,600,3,"high")).toBe(1.55);
    expect(boundedCanvasPixelRatio(400,600,1,"high")).toBe(1);
  });
  it("caps total drawing-buffer pixel area on high density and large displays",()=>{
    for(const q of ["balanced","high"] as const){
      for(const [w,h] of [[1080,1920],[1920,1080],[2048,1536],[3840,2160]]){
        const ratio=boundedCanvasPixelRatio(w,h,3,q);
        expect(ratio).toBeGreaterThan(0);
        expect(estimatedDrawingBufferPixels(w,h,ratio))
          .toBeLessThanOrEqual(FRAMEBUFFER_PIXEL_LIMIT[q]);
      }
    }
    expect(boundedCanvasPixelRatio(1920,1080,2,"high"))
      .toBeCloseTo(Math.sqrt(3_200_000/(1920*1080)),5);
  });
  it("never overrides the existing voluntary adaptive resolution downshift",()=>{
    const full=boundedCanvasPixelRatio(550,550,3,"balanced",1);
    const lowered=boundedCanvasPixelRatio(550,550,3,"balanced",.69);
    expect(lowered).toBeLessThan(full);
    expect(lowered).toBeCloseTo(1.08*.69);
    expect(boundedCanvasPixelRatio(2000,1200,3,"high",.69))
      .toBeLessThanOrEqual(1.55*.69);
    const largeDefault=boundedCanvasPixelRatio(3840,2160,3,"high",1);
    const largeSlow=boundedCanvasPixelRatio(3840,2160,3,"high",.83);
    expect(largeSlow).toBeCloseTo(largeDefault*.83,6);
  });
  it("rejects invalid dimensions or scale; an invalid DPR degrades safely",()=>{
    for(const input of [[0,900,2,"balanced"],[-1,900,2,"high"],[NaN,2,1,"balanced"],[3,Infinity,2,"high"],
      [500,500,2,"balanced",0],[500,500,2,"high",2]] as const){
      expect(()=>boundedCanvasPixelRatio(input[0],input[1],input[2],
        input[3] as "balanced"|"high",input.length===5?input[4]:1)).toThrow();
    }
    expect(boundedCanvasPixelRatio(550,550,NaN,"high")).toBe(1);
    expect(()=>estimatedDrawingBufferPixels(0,10,1)).toThrow();
  });
});
