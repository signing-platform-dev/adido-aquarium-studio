import {describe,it,expect} from "vitest";
import {studies,selectStudies,sourcePhotoCount,canPublish,reviewPhotoUrl} from "../src/showcase/projects";
describe("private rights-gated AQUAFORM showroom",()=>{
 it("indexes all twelve supplied photo references without duplication",()=>{
  expect(sourcePhotoCount()).toBe(12);const ids=studies.flatMap(x=>x.photos.map(p=>p.id));expect(new Set(ids).size).toBe(ids.length);
 });
 it("does not publish unverified manufacturer work",()=>{expect(studies.every(p=>p.permission==="pending"&&!canPublish(p))).toBe(true)});
 it("fails closed for public media",()=>{for(const p of studies)for(const r of p.photos)
  expect(reviewPhotoUrl(r.id,false)).toBeNull();});
 it("only allows vetted paths in local private review",()=>{
  expect(reviewPhotoUrl("1000146702",true)).toBe("/review-media/1000146702.jpg");
  expect(reviewPhotoUrl("../secret",true)).toBeNull();
 });
 it("has functioning design filters and search",()=>{
  expect(selectStudies("integrated").every(p=>p.kind==="integrated")).toBe(true);
  expect(selectStudies("all","MARBLE").map(p=>p.id)).toEqual(["marble"]);
  expect(selectStudies("compact","gold")).toEqual([]);
 });
});
