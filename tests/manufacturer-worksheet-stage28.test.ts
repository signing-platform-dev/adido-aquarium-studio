import {describe,it,expect} from "vitest";
import {DEFAULT_DESIGN,cloneDesign,makePlacement} from "../src/state/design";
import {buildManufacturerWorksheet} from "../src/configurator/manufacturerWorksheetV28";

describe("Stage 28 manufacturer-facing concept worksheet",()=>{
 it("preserves dimensions and distinguishes external bounding volume from actual water",()=>{
  const sheet=buildManufacturerWorksheet(DEFAULT_DESIGN);
  expect(sheet.envelope).toEqual({widthCm:100,depthCm:45,heightCm:50,externalBoundingVolumeLitres:225});
  expect(sheet.format).toBe("AQUAFORM_CONCEPT_REVIEW_WORKSHEET");
  expect(sheet.intent).toBe("offline_manual_review_only");
  expect(sheet.reviewRequired).toBe(true);
  expect(sheet.noPrices).toBe(true);
  expect(sheet.noEngineeringApproval).toBe(true);
  expect(sheet.noAutomaticSubmission).toBe(true);
  expect(sheet.rows).toHaveLength(8);
  expect(sheet.rows.find(x=>x.id==="water")?.status).toBe("decision-needed");
 });
 it("reports user-selected features without pretending they are independently approved",()=>{
  const d=cloneDesign(DEFAULT_DESIGN);
  d.structure.family="integrated";
  d.options.waterSystem="marine";d.options.filtration="sump";
  d.options.services="installation";
  d.placements.push(makePlacement("goldfish","illustrative-fish"));
  const sheet=buildManufacturerWorksheet(d);
  expect(sheet.rows.find(x=>x.id==="water")?.status).toBe("selected-for-review");
  expect(sheet.rows.find(x=>x.id==="filtration")?.status).toBe("specialist-review");
  expect(sheet.rows.find(x=>x.id==="architecture")?.customerPreference).toMatch(/media-wall/);
  expect(sheet.attentionNotes.some(x=>x.id==="integration")).toBe(true);
  expect(sheet.attentionNotes.some(x=>x.id==="fish")).toBe(true);
  expect(sheet.rows.some(x=>x.manufacturerQuestion.includes("Confirm"))).toBe(true);
 });
 it("denies invalid, unlicensed or customer-personal extra worksheet data",()=>{
  expect(()=>buildManufacturerWorksheet({...DEFAULT_DESIGN,widthCm:-20})).toThrow();
  const raw=JSON.stringify(buildManufacturerWorksheet(DEFAULT_DESIGN));
  for(const forbidden of ['"email"','"customerName"','"phone"','"roomPhoto"',
    '"payment"','"priceMinor"','"orderId"','"approvedByManufacturer"'])
    expect(raw).not.toContain(forbidden);
  expect(raw).not.toContain("http");
 });
});
