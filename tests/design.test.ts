import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, DesignHistory, cloneDesign, externalVolumeLitres, makePlacement, validateDesign } from "../src/state/design";

describe("Aquarium design model", () => {
  it("calculates external volume correctly", () => {
    expect(externalVolumeLitres(DEFAULT_DESIGN)).toBe(225);
  });
  it("does not accept invalid or mixed-version saved states", () => {
    expect(validateDesign({ ...DEFAULT_DESIGN, version: 999 })).toBeNull();
    expect(validateDesign({ ...DEFAULT_DESIGN, widthCm: -1 })).toBeNull();
    expect(validateDesign({ ...DEFAULT_DESIGN, placements: [{ ...makePlacement("anubias", "p1"), assetId: "bad" }] })).toBeNull();
  });
  it("clamps positions to the tank", () => {
    expect(makePlacement("anubias", "p1", 3, -8)).toMatchObject({ x: 1, z: -1 });
  });
  it("undoes and redoes without sharing references", () => {
    const original = cloneDesign(DEFAULT_DESIGN);
    const history = new DesignHistory();
    history.record(original);
    const edited = cloneDesign(original);
    edited.placements.push(makePlacement("seiryu", "p1"));
    const restored = history.undo(edited)!;
    expect(restored.placements).toHaveLength(0);
    expect(history.redo(restored)!.placements).toHaveLength(1);
    expect(original.placements).toHaveLength(0);
  });
  it("rejects duplicate object IDs", () => {
    const p = makePlacement("fern", "duplicated");
    expect(validateDesign({ ...DEFAULT_DESIGN, placements: [p, p] })).toBeNull();
  });
});
