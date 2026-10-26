import {describe,it,expect} from "vitest";
import {FINISH_SPECS,sampleFinish,makeFinishMaterial,textureSize,approximateTextureBytes} from "../src/scene/materialLibrary";
describe("visual V3 local procedural PBR cabinet finishes",()=>{
  it("defines truthful concept categories for all six UI finishes",()=>{
    expect(Object.keys(FINISH_SPECS).sort()).toEqual(["black","graphite","ivory","marble","oak","walnut"]);
    expect(FINISH_SPECS.marble.category).toBe("stone-effect-concept");
  });
  it("produces stable bounded swatches with detail",()=>{
    for(const finish of Object.keys(FINISH_SPECS) as (keyof typeof FINISH_SPECS)[]){
      const a=sampleFinish(finish,.277,.685);
      expect(a).toEqual(sampleFinish(finish,.277,.685));
      expect(Object.values(a).every(Number.isFinite)).toBe(true);
      expect(a.r).toBeGreaterThanOrEqual(0);expect(a.b).toBeLessThanOrEqual(255);
      expect(a.height).toBeGreaterThanOrEqual(0);
      expect(a.height).toBeLessThanOrEqual(1);
    }
    expect(sampleFinish("walnut",.13,.14)).not.toEqual(sampleFinish("walnut",.85,.75));
    expect(sampleFinish("marble",.13,.14)).not.toEqual(sampleFinish("marble",.85,.75));
  });
  it("respects texture-memory tiers and gives actual colour/bump texture objects",()=>{
    expect(textureSize("high")).toBe(256);
    expect(textureSize("balanced")).toBe(128);
    expect(approximateTextureBytes("high")).toBeGreaterThan(approximateTextureBytes("balanced"));
    const high=makeFinishMaterial("marble","high");
    const low=makeFinishMaterial("oak","balanced");
    expect(high.map).toBeTruthy();
    expect(high.bumpMap).toBeTruthy();
    expect((low.map?.image as {width:number}).width).toBe(128);
    expect(low.bumpMap).toBeNull();
    high.map?.dispose();high.bumpMap?.dispose();high.dispose();
    low.map?.dispose();low.dispose();
  });
});
