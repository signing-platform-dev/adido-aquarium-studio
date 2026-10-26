import { describe, expect, it } from "vitest";
import { candidateScore, describeFindings, iou, normalizeDetections, overlap, roomCandidates } from "../src/ai/placement";

const sofa = {label:"couch",score:.94,bbox:[.31,.45,.40,.40] as [number,number,number,number]};
const tv = {label:"tv",score:.88,bbox:[.06,.27,.17,.24] as [number,number,number,number]};
describe("Stage 4A learned object detection and candidate-ranking contracts",()=>{
  it("normalizes and confidence-filters raw neural detections",()=>{
    const data=normalizeDetections([
      {class:"couch",score:.92,bbox:[100,200,240,160]},
      {class:"chair",score:.21,bbox:[0,0,30,45]},
      {class:"tv",score:.81,bbox:[480,20,100,50]}
    ],640,480);
    expect(data).toHaveLength(2);
    expect(data[0].label).toBe("couch");
    expect(data[0].bbox[0]).toBeCloseTo(.15625,5);
  });
  it("scores visible obstruction overlap as less desirable",()=>{
    const clear={x:.76,y:.38,width:.2,height:.19};
    const obstructed={x:.35,y:.50,width:.2,height:.19};
    expect(candidateScore(clear,[sofa])).toBeGreaterThan(candidateScore(obstructed,[sofa]));
    expect(iou(clear,obstructed)).toBe(0);
    expect(overlap(clear,clear)).toBeCloseTo(.038,6);
  });
  it("ranks three best visual compositions without pretending they are measured",()=>{
    const options=roomCandidates([sofa,tv],1.55,2);
    expect(options).toHaveLength(3);
    expect(options[0].score).toBeGreaterThanOrEqual(options[2].score);
    for(const item of options){
      expect(item.rect.x).toBeGreaterThanOrEqual(0);
      expect(item.rect.y).toBeGreaterThanOrEqual(0);
      expect(item.rect.x+item.rect.width).toBeLessThanOrEqual(1);
      expect(item.rect.y+item.rect.height).toBeLessThanOrEqual(1);
      expect(item.caution.some(x=>x.includes("wall strength"))).toBe(true);
    }
  });
  it("returns uncertainty instead of inventing objects",()=>{
    const notes=describeFindings([]);
    expect(notes.join(" ")).toContain("does not mean the room is empty");
    expect(notes.join(" ")).toContain("power outlets");
  });
  it("mentions detections without claiming physical measurement",()=>{
    const notes=describeFindings([sofa,{label:"dog",score:.86,bbox:[.1,.1,.2,.2]}]);
    expect(notes.join(" ")).toContain("dog");
    expect(notes.join(" ")).toContain("furniture");
    expect(notes.join(" ")).toContain("walls");
  });
});
