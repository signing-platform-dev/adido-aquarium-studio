import test from "node:test";
import assert from "node:assert/strict";
import {smokeV12,V12_JS,V12_ORIGIN,V12_SOURCE} from "./visual-v12-smoke.mjs";

function fakeResponse(path,kind="normal"){
  const base={"x-robots-tag":"noindex, nofollow","x-aquaform-commerce":"disabled",
    "x-aquaform-preview-revision":V12_SOURCE};
  if(path==="/")return new Response('<script src="'+V12_JS+'"></script>',{
    status:200,headers:{...base,"content-type":"text/html"}});
  if(path==="/collection/")return new Response("<html>Collection</html>",{
    status:200,headers:{...base,"content-type":"text/html"}});
  if(path==="/build-source.json")return Response.json({source_commit:V12_SOURCE});
  if(path==="/_review/health")return Response.json({mode:"visual-only",backend:false,
    commerce:kind==="commerce",notifications:false,mediaPublication:false});
  if(path===V12_JS)return new Response(null,{status:200,
    headers:{...base,"content-type":"text/javascript"}});
  return new Response("Not available in the visual preview",{status:kind==="route_leak"?200:404});
}
function fakeFetch(kind="normal",seen=[]){
 return async (url,options)=>{
   const path=new URL(url).pathname;
   seen.push({path,options});
   return fakeResponse(path,kind);
 };
}
test("V12 smoke verifies source, immutable code, noindex, locked routes without a POST",async()=>{
 const calls=[];
 const result=await smokeV12(fakeFetch("normal",calls));
 assert.equal(result.commerce,false);
 assert.equal(result.source,V12_SOURCE);
 assert.deepEqual(calls.map(c=>c.path),[
  "/","/collection/","/build-source.json","/_review/health",V12_JS,
  "/api/commerce/config","/api/commerce/requests","/staff"]);
 for(const x of calls){
   assert.ok(["GET","HEAD"].includes(x.options.method));
   assert.equal(x.options.redirect,"manual");
   assert.equal("body" in x.options,false);
 }
});
test("V12 smoke fails closed on commerce being enabled",async()=>{
 await assert.rejects(()=>smokeV12(fakeFetch("commerce")),/commercial or backend capability/);
 await assert.rejects(()=>smokeV12(fakeFetch("route_leak")),/expected 404/);
});
test("V12 smoke refuses unrelated hosts",async()=>{
 await assert.rejects(()=>smokeV12(fakeFetch(),"https://customer-commerce.example"),/non-approved hostname/);
});
