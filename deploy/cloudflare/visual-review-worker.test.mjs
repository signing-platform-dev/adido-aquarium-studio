import test from "node:test";
import assert from "node:assert/strict";
import worker from "./visual-review-worker.js";

const revision="a".repeat(40);
const files={"index.html":"<!doctype html><title>Preview</title>",
  "collection/index.html":"<!doctype html><title>Collection</title>",
  "assets/hello.js":"console.log('studio')","assets/hello.css":"body{background:#fff}",
  "build-source.json":JSON.stringify({source_commit:revision})};
const kv={get:async(key,option)=>{
  if(key==="review/active-manifest")
    return {revision,paths:Object.keys(files)};
  const prefix="review/"+revision+"/";
  return Object.hasOwn(files,key.slice(prefix.length))&&key.startsWith(prefix)?
    files[key.slice(prefix.length)]:null;
}};
const send=(pathname,method="GET")=>worker.fetch(new Request("https://preview.example"+pathname,{method}),{VISUAL_ASSETS:kv});
test("serves immutable JS and noindex HTML in an isolated static-only preview",async()=>{
  let response=await send("/");
  assert.equal(response.status,200);
  assert.match(await response.text(),/Preview/);
  assert.match(response.headers.get("x-robots-tag"),/noindex/);
  assert.match(response.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  assert.equal(response.headers.get("cache-control"),"no-store");
  response=await send("/assets/hello.js");
  assert.equal(response.status,200);
  assert.match(response.headers.get("content-type"),/javascript/);
  assert.match(response.headers.get("cache-control"),/immutable/);
  assert.match(await response.text(),/studio/);
  response=await send("/collection/");
  assert.equal(response.status,200);
  assert.match(await response.text(),/Collection/);
});
test("never forwards commercial/customer endpoints or accepts form submissions",async()=>{
  for(const path of ["/api/commerce/requests","/api/commerce/config","/staff",
    "/admin/finance","/server/commerce-worker.mjs","/.env","/unknown","/assets/unknown.js"]){
    const response=await send(path);
    assert.equal(response.status,404,path);
  }
  assert.equal((await send("/", "POST")).status,405);
  assert.equal((await send("/assets/hello.js","HEAD")).status,200);
  const health=await send("/_review/health");
  assert.equal((await health.json()).commerce,false);
});
test("unbound or incomplete KV fails without serving mixed-version files",async()=>{
  assert.equal((await worker.fetch(new Request("https://preview.example/"),{})).status,404);
  const missing={get:async key=>key==="review/active-manifest"?
    {revision,paths:["index.html"]}:null};
  assert.equal((await worker.fetch(new Request("https://preview.example/"),
    {VISUAL_ASSETS:missing})).status,503);
});
