import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, DESIGN_VERSION, cloneDesign, makePlacement, validateDesign } from "../src/state/design";
import { applyPreset, createBrief, offsetsToNormalised, placementOffsetsCm, reviewDesign, snapPosition } from "../src/configurator/logic";

describe("Stage 3 — professional aquarium configurator", () => {
  it("retains saved Stage 1/2 layouts when migrating from version 1", () => {
    const draft = {...cloneDesign(DEFAULT_DESIGN), version:1, options:undefined, placements:[makePlacement("anubias","original")]};
    const restored = validateDesign(draft);
    expect(restored?.version).toBe(DESIGN_VERSION);
    expect(restored?.placements[0].assetId).toBe("anubias");
    expect(restored?.options.snapCm).toBe(5);
  });
  it("rejects unexpected equipment choices and coordinate overflow", () => {
    expect(validateDesign({...DEFAULT_DESIGN, options:{...DEFAULT_DESIGN.options, filtration:"magic"}})).toBeNull();
    expect(validateDesign({...DEFAULT_DESIGN, options:{...DEFAULT_DESIGN.options, snapCm:20}})).toBeNull();
    expect(validateDesign({...DEFAULT_DESIGN, placements:[{...makePlacement("fern","f"), x: 100}]})).toBeNull();
  });
  it("converts centred placement to centimetres and round trips", () => {
    const p={x:.5,z:-.5};
    const point=placementOffsetsCm(p,DEFAULT_DESIGN);
    expect(point).toEqual({xCm:20,zCm:-7.9});
    const normalized=offsetsToNormalised(point.xCm,point.zCm,DEFAULT_DESIGN);
    expect(normalized.x).toBeCloseTo(.5,4);
    expect(normalized.z).toBeCloseTo(-.5,1);
  });
  it("snaps to a configurable centimetre increment without escaping bounds", () => {
    const d=cloneDesign(DEFAULT_DESIGN);
    d.options.snapCm=10;
    const p=snapPosition(.14,-.64,d);
    const cm=placementOffsetsCm(p,d);
    expect(cm.xCm).toBe(10);
    expect(cm.zCm).toBe(-10);
    const edge=snapPosition(2,-3,d);
    expect(edge.x).toBeLessThanOrEqual(1);
    expect(edge.z).toBeGreaterThanOrEqual(-1);
  });
  it("loads editorial aquascape presets as safe concepts", () => {
    const d=applyPreset(DEFAULT_DESIGN,"nature","preview");
    expect(d.placements.length).toBeGreaterThan(3);
    expect(d.placements.every(p=>p.id.startsWith("preview-"))).toBe(true);
    expect(DEFAULT_DESIGN.placements.length).toBe(0);
    const reef=applyPreset(DEFAULT_DESIGN,"reef","reef");
    expect(reef.options.waterSystem).toBe("marine");
  });
  it("warns on mismatched lighting and reminds customers of manufacturer review", () => {
    const d=cloneDesign(DEFAULT_DESIGN);
    d.options.waterSystem="freshwater";
    d.options.lighting="reef";
    d.placements.push(makePlacement("goldfish","fish1"));
    const result=reviewDesign(d);
    expect(result.some(w=>w.id==="lighting"&&w.level==="attention")).toBe(true);
    expect(result.some(w=>w.id==="livestock")).toBe(true);
    expect(result.some(w=>w.id==="no-price")).toBe(true);
  });
  it("generates complete nonbinding manufacturer brief", () => {
    const d=cloneDesign(DEFAULT_DESIGN);
    d.options.standType="cabinet";d.options.finish="walnut";
    d.options.services="installation";d.placements.push(makePlacement("driftwood","one"));
    const text=createBrief(d);
    expect(text).toContain("Storage cabinet");
    expect(text).toContain("Dark walnut");
    expect(text).toContain("Delivery and installation requested");
    expect(text).toContain("225 litres");
    expect(text).toContain("NOT AN ORDER");
    expect(text).toContain("driftwood");
  });
});
