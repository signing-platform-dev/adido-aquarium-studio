import {describe,it,expect} from "vitest";
import {browseStudies,directions,describeComparison,CompareSelection} from "../src/showcase/experienceV27";
import {studies} from "../src/showcase/projects";
import {publicRightsStatus,PRIVATE_PHOTO_REFERENCE_IDS,
  PRIVATE_VIDEO_REFERENCE_IDS,publicAssetUrlForPrivateReference} from "../src/showcase/mediaInventoryV26";

describe("Stage 27 guided concept showroom",()=>{
 it("curates exactly the original nine private-reference ideas without publishing photos",()=>{
   expect(browseStudies().map(s=>s.id)).toEqual(studies.map(s=>s.id));
   expect(browseStudies("quiet-corner").every(s=>s.kind==="compact")).toBe(true);
   expect(browseStudies("centre-stage").every(s=>s.kind==="statement")).toBe(true);
   expect(browseStudies("built-in").every(s=>s.kind==="integrated")).toBe(true);
   expect(directions).toHaveLength(4);
 });
 it("supports stable search and independent ordering",()=>{
   expect(browseStudies("all"," marble ").map(s=>s.id)).toEqual(["marble"]);
   const asc=browseStudies("all","","name-asc").map(s=>s.title);
   const desc=browseStudies("all","","name-desc").map(s=>s.title);
   expect(asc).toEqual([...asc].sort((a,b)=>a.localeCompare(b,"en",{sensitivity:"base"})));
   expect(desc).toEqual([...asc].reverse());
   expect(studies.map(s=>s.id)).toEqual(browseStudies().map(s=>s.id));
 });
 it("keeps comparison ephemeral with at most two valid choices",()=>{
   const c=new CompareSelection();
   expect(c.toggle("not-a-real-study")).toBe("invalid");
   expect(c.toggle("marble")).toBe("selected");
   expect(c.toggle("media-wall")).toBe("selected");
   expect(c.toggle("white-corner")).toBe("full");
   expect(c.selected.map(x=>x.id)).toEqual(["marble","media-wall"]);
   expect(c.toggle("marble")).toBe("removed");
   expect(c.toggle("white-corner")).toBe("selected");
   c.clear();expect(c.count).toBe(0);
   expect(c.selected).toEqual([]);
 });
 it("explains architectural differences without unapproved sizes or prices",()=>{
   const compact=describeComparison(studies.find(s=>s.id==="black-compact")!);
   const integrated=describeComparison(studies.find(s=>s.id==="media-wall")!);
   expect(compact.format).toContain("Compact");
   expect(integrated.manufacturerReview).toContain("electrical");
   for(const result of [compact,integrated]){
     expect(result.manufacturerReview).toBeTruthy();
     expect(JSON.stringify(result)).not.toMatch(/GHS|£|\$\d|guaranteed|approved installation/i);
   }
 });
 it("makes media rights limitations explicit with no public URLs",()=>{
   const status=publicRightsStatus();
   expect(status).toEqual({privatePhotos:12,privateVideos:2,
     publishedManufacturerAssets:0,publishedTechnicalModels:0});
   expect(new Set(PRIVATE_PHOTO_REFERENCE_IDS).size).toBe(12);
   expect(PRIVATE_VIDEO_REFERENCE_IDS).toEqual(["1000146685","1000146687"]);
   expect(publicAssetUrlForPrivateReference(PRIVATE_PHOTO_REFERENCE_IDS[0])).toBeNull();
 });
});
