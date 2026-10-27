import {describe,it,expect} from "vitest";
import {cloneDesign,DEFAULT_DESIGN,makePlacement,validateDesign} from "../src/state/design";
import {makeManufacturerReviewPack,parseManufacturerReviewPack} from "../src/commerce/manufacturerHandoff";

describe("Stage 13 offline manufacturer handoff",()=>{
  it("creates a structured, strictly concept-only manufacturer packet",()=>{
    const design=cloneDesign(DEFAULT_DESIGN);
    design.placements=[makePlacement("anubias","test-piece"),makePlacement("seiryu","test-rock")];
    const pack=makeManufacturerReviewPack(design);
    expect(pack.schemaVersion).toBe(1);
    expect(pack.designVersion).toBe(3);
    expect(pack.intent).toBe("manual_review_only");
    expect(pack.envelope).toMatchObject({widthCm:100,depthCm:45,heightCm:50,externalBoundingVolumeLitres:225});
    expect(pack.design.placements).toHaveLength(2);
    expect(pack.notices.noPriceOrOrder).toBe(true);
    expect(pack.notices.noPrivateRoomData).toBe(true);
    expect(pack.reviewRequired.length).toBeGreaterThanOrEqual(3);
    expect(parseManufacturerReviewPack(JSON.parse(JSON.stringify(pack)))).toEqual(pack);
    expect(pack.design).not.toBe(design);
    expect(pack.design.placements).not.toBe(design.placements);
  });
  it("does not contain identity, photographs, contacts, quotation, payments or a submission endpoint",()=>{
    const raw=JSON.stringify(makeManufacturerReviewPack(DEFAULT_DESIGN));
    for(const forbidden of ['"email"','"phone"','"image"','"roomPhoto"','"customerName"',
      '"totalMinor"','"price"','"payment"','"receipt"','"submitUrl"'])
      expect(raw).not.toContain(forbidden);
  });
  it("rejects corrupted or extra information in review payloads",()=>{
    const pack=makeManufacturerReviewPack(DEFAULT_DESIGN);
    expect(parseManufacturerReviewPack({...pack,email:"not-permitted@example.com"})).toBeNull();
    expect(parseManufacturerReviewPack({...pack,format:"CUSTOMER_ORDER"})).toBeNull();
    expect(parseManufacturerReviewPack({...pack,envelope:{...pack.envelope,widthCm:999}})).toBeNull();
    expect(parseManufacturerReviewPack({...pack,design:{...pack.design,widthCm:-3}})).toBeNull();
    expect(parseManufacturerReviewPack({...pack,design:{...pack.design,version:2}})).toBeNull();
    expect(parseManufacturerReviewPack(null)).toBeNull();
    expect(()=>makeManufacturerReviewPack({...DEFAULT_DESIGN,widthCm:-1})).toThrow();
  });
  it("preserves all valid equipment choices after offline roundtrip",()=>{
    const design=cloneDesign(DEFAULT_DESIGN);
    design.options={...design.options,waterSystem:"marine",filtration:"sump",lighting:"reef",services:"installation"};
    const saved=JSON.parse(JSON.stringify(makeManufacturerReviewPack(design)));
    const restored=parseManufacturerReviewPack(saved);
    expect(restored?.design.options).toEqual(design.options);
    expect(validateDesign(restored?.design)).toEqual(design);
  });
});
