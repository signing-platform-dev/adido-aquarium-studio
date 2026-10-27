import test from "node:test";
import assert from "node:assert/strict";
import worker from "./visual-review-worker.js";

const revision="a".repeat(40);
const files={"index.html":"<!doctype html><title>Preview</title>",
  "collection/index.html":"<!doctype html><title>Collection</title>",
  "privacy/index.html":"<!doctype html><title>Privacy choices</title>",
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
  response=await send("/privacy/");
  assert.equal(response.status,200);
  assert.match(await response.text(),/Privacy choices/);
  assert.match(response.headers.get("x-robots-tag"),/noindex/);
  // A 308 is still an HTTP response in the public visual review: it must
  // carry exactly the same indexing/privacy guards as ordinary HTML.
  for(const short of ["/privacy","/collection"]){
    const redirect=await send(short,"GET");
    assert.equal(redirect.status,308);
    assert.equal(redirect.headers.get("cache-control"),"no-store");
    assert.match(redirect.headers.get("x-robots-tag"),/noindex/);
    assert.equal(redirect.headers.get("x-frame-options"),"DENY");
    assert.match(redirect.headers.get("location"),new RegExp(short+"/$"));
    assert.match(redirect.headers.get("permissions-policy"),/payment=\(\)/);
  }
  assert.equal((await send("/privacy/","POST")).status,405);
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

test("can reuse only explicitly pinned immutable chunk from earlier verified source",async()=>{
  const older="b".repeat(40),active="c".repeat(40),calls=[];
  const kv={async get(key){
    calls.push(key);
    if(key==="review/active-manifest")return {
      revision:active,paths:["index.html","assets/hello.js"],
      assetRevisions:{"assets/hello.js":older}
    };
    if(key===`review/${active}/index.html`)return "<h1>Current V8</h1>";
    if(key===`review/${older}/assets/hello.js`)return "console.log('immutable chunk')";
    return null;
  }};
  const homepage=await worker.fetch(new Request("https://preview.example/"),{VISUAL_ASSETS:kv});
  assert.equal(homepage.status,200);
  assert.match(await homepage.text(),/Current V8/);
  const chunk=await worker.fetch(new Request("https://preview.example/assets/hello.js"),{VISUAL_ASSETS:kv});
  assert.equal(chunk.status,200);
  assert.match(await chunk.text(),/immutable chunk/);
  assert.equal(calls.some(x=>x===`review/${older}/assets/hello.js`),true);
  assert.equal(chunk.headers.get("X-AQUAFORM-Preview-Revision"),active);
});
test("rejects invalid alias or one that points HTML into an older preview",async()=>{
  for(const bad of [
    {"assets/hello.js":"../old"},
    {"index.html":"b".repeat(40)}
  ]){
    const kv={get:async key=>key==="review/active-manifest"?
      {revision:"c".repeat(40),paths:["index.html","assets/hello.js"],assetRevisions:bad}:
      "old-content-should-never-leak"};
    const route=Object.hasOwn(bad,"index.html")?"/":"/assets/hello.js";
    const response=await worker.fetch(new Request("https://preview.example"+route),{VISUAL_ASSETS:kv});
    assert.equal(response.status,503);
  }
});

test("a V8-scoped manifest isolates V8 from the published V7 preview",async()=>{
  const current="c".repeat(40),older="b".repeat(40);
  const read=[];
  const kv={get:async key=>{
    read.push(key);
    if(key==="review/v8-active-manifest")return {
      revision:current,paths:["index.html","assets/existing.js"],
      assetRevisions:{"assets/existing.js":older}
    };
    if(key===`review/${current}/index.html`)return "<h1>Fresh V8</h1>";
    if(key===`review/${older}/assets/existing.js`)return "console.log('shared immutable')";
    return null;
  }};
  const env={VISUAL_ASSETS:kv,VISUAL_MANIFEST_KEY:"review/v8-active-manifest"};
  assert.equal((await worker.fetch(new Request("https://preview.example/"),env)).status,200);
  assert.equal((await worker.fetch(new Request("https://preview.example/assets/existing.js"),env)).status,200);
  assert.ok(read.includes("review/v8-active-manifest"));
  assert.ok(!read.includes("review/active-manifest"));
  assert.equal((await worker.fetch(new Request("https://preview.example/"),
    {...env,VISUAL_MANIFEST_KEY:"review/../../private"})).status,503);
});
