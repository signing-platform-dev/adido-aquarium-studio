import {describe,it,expect} from "vitest";
import {canAddPlacement,MAX_PLACEMENTS} from "../src/state/limits";
describe("saved aquarium placement ceiling",()=>{
  it("accepts only safe nonnegative integer counts below the persisted limit",()=>{
    expect(MAX_PLACEMENTS).toBe(120);
    expect(canAddPlacement(0)).toBe(true);
    expect(canAddPlacement(119)).toBe(true);
    expect(canAddPlacement(120)).toBe(false);
    expect(canAddPlacement(121)).toBe(false);
  });
  it("refuses invalid counts rather than corrupting the saved design",()=>{
    for(const count of [-1,NaN,Infinity,1.5,Number.MAX_SAFE_INTEGER+1])
      expect(canAddPlacement(count)).toBe(false);
  });
});
