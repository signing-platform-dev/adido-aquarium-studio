import {describe,it,expect} from "vitest";
import {STUDIO_LOCAL_KEYS,GALLERY_STORAGE_KEY,eraseStudioLocalDrafts} from "../src/state/localData";
import {STORAGE_KEY} from "../src/state/design";
describe("Stage31 explicit browser-only data removal",()=>{
 it("enumerates only the 2 owned local storage keys",()=>{
  expect(STUDIO_LOCAL_KEYS).toEqual([STORAGE_KEY,GALLERY_STORAGE_KEY]);
  expect(new Set(STUDIO_LOCAL_KEYS).size).toBe(2);
 });
 it("removes AQUAFORM drafts without deleting unrelated data",()=>{
  const values=new Map<string,string>([[STORAGE_KEY,"design"],[GALLERY_STORAGE_KEY,"saved"],["unrelated","keep"]]);
  const result=eraseStudioLocalDrafts({removeItem:k=>{values.delete(k)}});
  expect(result.removed).toEqual([STORAGE_KEY,GALLERY_STORAGE_KEY]);
  expect(result.blocked).toEqual([]);
  expect(values).toEqual(new Map([["unrelated","keep"]]));
 });
 it("isolates per-key failures without claiming deletion",()=>{
  const result=eraseStudioLocalDrafts({removeItem:k=>{if(k===STORAGE_KEY)throw Error("Blocked")}});
  expect(result.removed).toEqual([GALLERY_STORAGE_KEY]);
  expect(result.blocked).toEqual([STORAGE_KEY]);
 });
});
