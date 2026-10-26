import {describe,it,expect} from "vitest";
import {DEFAULT_DESIGN,DESIGN_VERSION,cloneDesign,makePlacement,validateDesign} from "../src/state/design";
import {ARCHITECTURE_FAMILIES,chooseArchitecture} from "../src/architecture/families";
import {createBrief,reviewDesign} from "../src/configurator/logic";
describe("Visual V2 manufacturer-first aquarium structures",()=>{
 it("offers three distinct geometry directions, within conceptual size bounds",()=>{
   expect(ARCHITECTURE_FAMILIES.map(f=>f.id)).toEqual(["compact","statement","integrated"]);
   for(const f of ARCHITECTURE_FAMILIES){
     expect(f.widthCm).toBeGreaterThanOrEqual(60);
     expect(f.widthCm).toBeLessThanOrEqual(200);
     expect(f.depthCm).toBeGreaterThanOrEqual(30);
     expect(f.heightCm).toBeGreaterThanOrEqual(35);
   }
 });
 it("migrates old v2 saved layouts to v3 without losing placements or preferences",()=>{
   const v2={...cloneDesign(DEFAULT_DESIGN),version:2,structure:undefined,
     options:{...DEFAULT_DESIGN.options,finish:"walnut"},
     placements:[makePlacement("anubias","fern-old"),makePlacement("driftwood","wood-old")]};
   const upgraded=validateDesign(v2);
   expect(upgraded).not.toBeNull();
   expect(upgraded!.version).toBe(DESIGN_VERSION);
   expect(upgraded!.structure.family).toBe("statement");
   expect(upgraded!.options.finish).toBe("walnut");
   expect(upgraded!.placements.map(x=>x.id)).toEqual(["fern-old","wood-old"]);
 });
 it("migrates older v1 gallery entries with preserved aquascape and defaults",()=>{
   const v1={...DEFAULT_DESIGN,version:1,options:undefined,structure:undefined,
     placements:[makePlacement("fern","old-p1")]};
   const revived=validateDesign(v1);
   expect(revived!.version).toBe(3);
   expect(revived!.placements).toHaveLength(1);
   expect(revived!.options.snapCm).toBe(5);
 });
 it("switches family dimensions and finishes without destroying custom aquatic interiors",()=>{
   const a=cloneDesign(DEFAULT_DESIGN);
   a.placements=[makePlacement("grass","treasured-piece")];
   a.options.filtration="sump";a.options.services="installation";
   const b=chooseArchitecture(a,"integrated");
   expect(b.structure).toEqual({family:"integrated",canopy:"slim"});
   expect(b.options.standType).toBe("cabinet");
   expect(b.options.finish).toBe("graphite");
   expect(b.widthCm).toBe(190);
   expect(b.placements).toEqual(a.placements);
   expect(b.placements).not.toBe(a.placements);
   expect(b.options.filtration).toBe("sump");
   expect(b.options.services).toBe("installation");
   expect(a.widthCm).toBe(100);
   expect(a.structure.family).toBe("statement");
   expect(validateDesign(b)).not.toBeNull();
 });
 it("allows user-edited dimensions and finishes independently of family label",()=>{
   const d=chooseArchitecture(DEFAULT_DESIGN,"compact");
   d.widthCm=111;d.options.finish="marble";d.structure.canopy="open";
   expect(validateDesign(d)).toEqual(d);
 });
 it("rejects spoofed structure values without inventing extra product families",()=>{
   expect(validateDesign({...DEFAULT_DESIGN,structure:{family:"mega",canopy:"slim"}})).toBeNull();
   expect(validateDesign({...DEFAULT_DESIGN,structure:{family:"compact",canopy:"floating"}})).toBeNull();
   expect(validateDesign({...DEFAULT_DESIGN,options:{...DEFAULT_DESIGN.options,finish:"steel"}})).toBeNull();
 });
 it("generates architectural brief and warns of built-in structural uncertainty",()=>{
   const d=chooseArchitecture(DEFAULT_DESIGN,"integrated");
   const brief=createBrief(d);
   expect(brief).toContain("Media-wall integration");
   expect(brief).toContain("Graphite");
   expect(brief).toContain("NOT AN ORDER");
   expect(reviewDesign(d).some(w=>w.id==="integration"&&w.level==="attention")).toBe(true);
 });
});
