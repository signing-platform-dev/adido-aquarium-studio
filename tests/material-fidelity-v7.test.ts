import {describe,it,expect} from "vitest";
import {FINISH_SPECS,makeFinishMaterial,normalFromHeight,roughnessForFinish} from "../src/scene/materialLibrary";
import {approximateTextureBytes} from "../src/scene/materialLibrary";

describe("Visual V7 furniture detail fidelity without private supplier scans",()=>{
  it("encodes neutral versus grooved tangent-space normals consistently",()=>{
    const flat=normalFromHeight(.5,.5,.5,.5);
    expect(flat[0]).toBeCloseTo(128,0);expect(flat[1]).toBeCloseTo(128,0);
    expect(flat[2]).toBe(255);
    const groove=normalFromHeight(.25,.75,.75,.25);
    expect(groove[0]).toBeLessThan(128);
    expect(groove[1]).toBeGreaterThan(128);
    expect(groove[2]).toBeLessThan(255);
  });
  it("keeps timber/stone surface roughness in a usable positive range",()=>{
    for(const finish of Object.keys(FINISH_SPECS) as (keyof typeof FINISH_SPECS)[]){
      for(const height of [0,.25,.5,.75,1]){
        const roughness=roughnessForFinish(finish,height);
        expect(roughness).toBeGreaterThanOrEqual(.12);
        expect(roughness).toBeLessThanOrEqual(.97);
      }
    }
    expect(roughnessForFinish("walnut",.1)).not.toBe(roughnessForFinish("walnut",.9));
  });
  it("uses extra maps only for Immersive and can dispose all texture resources",()=>{
    const high=makeFinishMaterial("walnut","high");
    const low=makeFinishMaterial("walnut","balanced");
    expect(high.normalMap).not.toBeNull();
    expect(high.roughnessMap).not.toBeNull();
    expect((high.normalMap?.image as {width:number}).width).toBe(256);
    expect(high.normalScale.x).toBeLessThan(.5);
    expect(low.normalMap).toBeNull();
    expect(low.roughnessMap).toBeNull();
    expect((low.map?.image as {width:number}).width).toBe(128);
    for(const m of [high,low]){
      m.map?.dispose();m.bumpMap?.dispose();m.normalMap?.dispose();
      m.roughnessMap?.dispose();m.dispose();
    }
    expect(approximateTextureBytes("high")).toBeGreaterThan(approximateTextureBytes("balanced"));
  });
});
