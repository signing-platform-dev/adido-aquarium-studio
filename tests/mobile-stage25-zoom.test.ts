import {describe,it,expect} from "vitest";
import {boundedCameraDistance} from "../src/scene/cameraZoomPolicyV25";

describe("Stage25 explicit zoom controls",()=>{
  it("zooms in and out without changing actual aquarium design dimensions",()=>{
    expect(boundedCameraDistance(10,.8,5,24)).toBe(8);
    expect(boundedCameraDistance(10,1.25,5,24)).toBe(12.5);
  });
  it("refuses to zoom through near/far boundaries",()=>{
    expect(boundedCameraDistance(6,.01,5,24)).toBe(5);
    expect(boundedCameraDistance(20,100,5,24)).toBe(24);
  });
  it("rejects NaN, infinity and invalid limits safely",()=>{
    for(const bad of [NaN,Infinity,-1,0])
      expect(()=>boundedCameraDistance(10,bad,5,24)).toThrow();
    expect(()=>boundedCameraDistance(10,.8,50,24)).toThrow();
    expect(()=>boundedCameraDistance(NaN,.8,5,24)).toThrow();
  });
});
