import { describe,it,expect } from "vitest";
import {studies,sourcePhotoCount,reviewPhotoUrl} from "../src/showcase/projects";
import {inspirationFor,inspirationFromSearch,designFromInspiration,inspirationHref,stepHref} from "../src/journey/flow";
import {cloneDesign,DEFAULT_DESIGN,makePlacement,validateDesign} from "../src/state/design";
describe("Visual V4 portfolio-to-studio safe handoff",()=>{
 it("maps every curated project to a known architecture without claiming a real SKU",()=>{
   for(const p of studies){
     const x=inspirationFor(p.id);
     expect(x).not.toBeNull();
     expect(["compact","statement","integrated"]).toContain(x?.family);
     expect(x?.note).toContain("not a verified manufacturer");
     expect(inspirationHref(p.id)).toContain(encodeURIComponent(p.id));
   }
   expect(inspirationFor("not-a-real-study")).toBeNull();
   expect(sourcePhotoCount()).toBe(12);
 });
 it("rejects unknown, oversized or ambiguous deep-links",()=>{
   expect(inspirationFromSearch("?inspiration=unknown")).toBeNull();
   expect(inspirationFromSearch("?inspiration=marble&inspiration=media-wall")).toBeNull();
   expect(inspirationFromSearch("?inspiration="+("x".repeat(181)))).toBeNull();
   expect(inspirationFromSearch("?inspiration=media-wall")?.family).toBe("integrated");
 });
 it("preserves all existing aquascapes and unrelated choices until explicit apply",()=>{
   const original=cloneDesign(DEFAULT_DESIGN);
   original.placements=[makePlacement("anubias","private-plant",.2,-.6)];
   original.options.waterSystem="marine";
   original.options.filtration="sump";
   const originalFinish=original.options.finish;
   const next=designFromInspiration(original,"marble")!;
   expect(next.structure.family).toBe("statement");
   expect(next.options.finish).toBe("marble");
   expect(next.placements).toEqual(original.placements);
   expect(next.placements).not.toBe(original.placements);
   expect(next.options.filtration).toBe("sump");
   expect(next.options.waterSystem).toBe("marine");
   expect(original.options.finish).toBe(originalFinish);
   expect(validateDesign(next)).not.toBeNull();
 });
 it("never exposes media or customer data in navigation and does not bypass rights",()=>{
   for(const study of studies){
     const href=inspirationHref(study.id)!;
     expect(href).toMatch(/^\/\?inspiration=[a-z0-9-]+#architectureChooser$/);
     for(const photo of study.photos){
       expect(href).not.toContain(photo.id);
       expect(reviewPhotoUrl(photo.id,false)).toBeNull();
     }
   }
   expect(stepHref("review")).toBe("/#commerceArea");
   expect(stepHref("room")).toBe("/#roomPlannerArea");
 });
});
