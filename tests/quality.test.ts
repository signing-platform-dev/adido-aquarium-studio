import {describe,it,expect} from "vitest";
import {initialRenderQuality,renderProfile} from "../src/scene/quality";
describe("Visual V3 reasonable renderer budgets",()=>{
  it("starts mobile, reduced-motion, low-memory, or low-core devices in balanced",()=>{
    expect(initialRenderQuality({coarsePointer:true,reducedMotion:false,hardwareConcurrency:8,deviceMemory:8})).toBe("balanced");
    expect(initialRenderQuality({coarsePointer:false,reducedMotion:true,hardwareConcurrency:8,deviceMemory:8})).toBe("balanced");
    expect(initialRenderQuality({coarsePointer:false,reducedMotion:false,hardwareConcurrency:2,deviceMemory:8})).toBe("balanced");
    expect(initialRenderQuality({coarsePointer:false,reducedMotion:false,hardwareConcurrency:8,deviceMemory:2})).toBe("balanced");
  });
  it("uses immersive by default only for non-touch high-resource devices",()=>{
    expect(initialRenderQuality({coarsePointer:false,reducedMotion:false,hardwareConcurrency:8,deviceMemory:8})).toBe("high");
  });
  it("budgets high quality strictly above mobile balance without affecting app controls",()=>{
    const low=renderProfile("balanced"),high=renderProfile("high");
    expect(high.pixelRatioCap).toBeGreaterThan(low.pixelRatioCap);
    expect(high.pebbles).toBeGreaterThan(low.pebbles);
    expect(high.reflectionEnv).toBe(true);
    expect(low.reflectionEnv).toBe(false);
    expect(low.transmission).toBe(0);
    expect(high.shadowResolution).toBeGreaterThan(low.shadowResolution);
  });
});
