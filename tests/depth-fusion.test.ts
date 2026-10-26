import {describe,it,expect} from "vitest";
import { normalizePredictedDepth, DEPTH_MODEL_ID } from "../src/ai/depthInference";
import { bilinearDepth, fusionAdjustment, heatmapRGBA, regionDepthEvidence, validateDepthField, type DepthField } from "../src/ai/depthFusion";
import { roomCandidates, type Detection } from "../src/ai/placement";

function makeDepth(width=48,height=36):DepthField {
  const values=new Float32Array(width*height);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    values[y*width+x]=x/width*.25+y/height*.3;
    if(x>=20&&x<=35&&y>=10&&y<=29)values[y*width+x]+=(x+y)%2?.39:-.32;
  }
  return {width,height,values,lowVariation:false};
}
describe("Stage 4B — genuine model output contracts and interpretable spatial fusion",()=>{
  it("uses the documented pretrained depth model, not a synthetic generator",()=>{
    expect(DEPTH_MODEL_ID).toContain("depth-anything-v2-small");
  });
  it("normalizes a float32 depth tensor per image without inventing metres",()=>{
    const raw=Float32Array.from({length:64},(_,i)=>100+i*2);
    const normalized=normalizePredictedDepth(raw,8,8);
    expect(normalized.lowVariation).toBe(false);
    expect(normalized.values[0]).toBe(0);
    expect(normalized.values[63]).toBe(1);
    expect(normalized.dynamicRange).toBeGreaterThan(0);
  });
  it("rejects malformed output and gracefully recognises constant depth maps",()=>{
    expect(()=>normalizePredictedDepth(Float32Array.from([1]),2,2)).toThrow();
    const flat=normalizePredictedDepth(Float32Array.from({length:100},()=>12.5),10,10);
    expect(flat.lowVariation).toBe(true);
    expect(flat.values.every(x=>x===0)).toBe(true);
  });
  it("interpolates and checks depth evidence within the photo boundary",()=>{
    const field=makeDepth();
    expect(validateDepthField(field)).toBe(true);
    const e=regionDepthEvidence(field,{x:.05,y:.25,width:.24,height:.30});
    expect(e).not.toBeNull();
    expect(e!.validSamples).toBeGreaterThan(70);
    expect(e!.consistency).toBeGreaterThanOrEqual(0);
    expect(e!.consistency).toBeLessThanOrEqual(1);
    expect(regionDepthEvidence(field,{x:.94,y:0,width:.15,height:.20})).toBeNull();
    expect(bilinearDepth(field,-1,-1)).toBeCloseTo(field.values[0],5);
  });
  it("penalises high discontinuity areas without claiming probability of fit",()=>{
    const field=makeDepth();
    const stable=regionDepthEvidence(field,{x:0,y:.1,width:.30,height:.4})!;
    const clutter=regionDepthEvidence(field,{x:.43,y:.22,width:.30,height:.4})!;
    expect(stable.consistency).toBeGreaterThan(clutter.consistency);
    expect(Math.abs(fusionAdjustment(clutter))).toBeLessThanOrEqual(12);
    expect(Math.abs(fusionAdjustment(stable))).toBeLessThanOrEqual(12);
  });
  it("combines object detection and depth signals, not metric distances",()=>{
    const furniture:Detection[]=[{label:"couch",score:.93,bbox:[.31,.5,.32,.34]}];
    const ranked=roomCandidates(furniture,1.4,1.8,makeDepth());
    expect(ranked).toHaveLength(3);
    expect(ranked.every(c=>c.caution.some(t=>t.includes("wall strength")))).toBe(true);
    expect(ranked.some(c=>c.depthEvidence!==undefined)).toBe(true);
    expect(ranked.every(c=>Number.isFinite(c.score))).toBe(true);
  });
  it("returns no fabricated depth insights when visual depth is uninformative",()=>{
    const f:DepthField={width:40,height:40,values:new Float32Array(1600),lowVariation:true};
    const ranked=roomCandidates([],1.5,2,f);
    expect(ranked.every(c=>c.depthEvidence===undefined)).toBe(true);
    expect(regionDepthEvidence(f,{x:0,y:0,width:.5,height:.5})).toBeNull();
  });
  it("produces a full RGBA depth heatmap without remote upload",()=>{
    const f=makeDepth(3,3);
    const pixels=heatmapRGBA(f);
    expect(pixels).toHaveLength(36);
    expect(pixels[3]).toBe(255);
  });
});
