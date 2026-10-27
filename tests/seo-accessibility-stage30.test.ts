import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
const read=(path:string)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
describe("Stage30 review-site accessibility, navigation and SEO safety",()=>{
 it("preserves noindex on every Vite HTML entry until product launch approval",()=>{
  for(const page of ["index.html","collection/index.html","privacy/index.html"]){
    const html=read(page);
    expect(html).toMatch(/name="robots"[^>]*noindex/);
    expect(html).toMatch(/name="description"/);
    expect(html).toMatch(/name="viewport"/);
  }
  expect(read("deploy/cloudflare/visual-review-worker.js"))
    .toMatch(/X-Robots-Tag":"noindex/);
 });
 it("includes correctly linked privacy path and keyboard bypass",()=>{
  const studio=read("src/main.ts");
  const collection=read("src/showcase/main.ts");
  expect(studio).toContain('href="#mainStudio"');
  expect(studio).toContain('id="mainStudio"');
  expect(studio).toContain('href="/privacy/"');
  expect(collection).toContain('href="#collectionMain"');
  expect(collection).toContain('id="collectionMain"');
  expect(collection).toContain('href="/privacy/"');
  expect(read("vite.config.ts")).toContain('privacy:"privacy/index.html"');
 });
 it("keeps reviewed visual Worker static-only for legal page, no POST or commerce",()=>{
  const worker=read("deploy/cloudflare/visual-review-worker.js");
  expect(worker).toContain('path==="/privacy/"');
  expect(worker).toContain('path==="/privacy"');
  expect(worker).toContain('!["GET","HEAD"].includes(request.method)');
  expect(worker).toContain('"/api"');
  expect(worker).toContain('"/staff"');
 });
 it("modal has Escape, Tab focus trap and returns focus to opener",()=>{
  const studio=read("src/main.ts");
  expect(studio).toContain("modalReturnFocus?.focus()");
  expect(studio).toContain('if(e.key==="Escape")');
  expect(studio).toContain('if(e.key!=="Tab")return');
 });
});
