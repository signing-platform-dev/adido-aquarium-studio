/** AQUAFORM Visual V10 public preview — safe anonymous GET/HEAD checks only. */
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

export const V10_ORIGIN="https://aquaform-visual-v10-review.adidogroup.workers.dev";
export const V10_SOURCE="5a13e3221901bc6de928fba913b04bfc1434aee4";
export const V10_JS="/assets/studio-DGVCjn2t.js";

function check(response,status,description){
  if(response.status!==status)throw Error(description+": HTTP "+response.status+" (expected "+status+")");
}
function verifyHeaders(response,kind) {
  if(!response.headers.get("x-robots-tag")?.includes("noindex"))
    throw Error(kind+": noindex preview header missing");
}
export async function smokeV10(fetcher=fetch,origin=V10_ORIGIN) {
  if(origin!==V10_ORIGIN)throw Error("Refusing to check a non-approved hostname");
  const get=async(path,method="GET")=>fetcher(origin+path,{
    method,redirect:"manual",headers:{accept:"text/html,application/json"}
  });
  const home=await get("/");
  check(home,200,"home");
  verifyHeaders(home,"home");
  if(home.headers.get("x-aquaform-commerce")!=="disabled"||
    home.headers.get("x-aquaform-preview-revision")!==V10_SOURCE)
    throw Error("Home is not the pinned, commerce-disabled Visual V10");
  const html=await home.text();
  if(!html.includes(V10_JS))throw Error("Home does not reference the signed-off V10 build");

  const collection=await get("/collection/");
  check(collection,200,"collection");
  verifyHeaders(collection,"collection");
  if(!collection.headers.get("content-type")?.includes("text/html"))
    throw Error("Collection does not return HTML");

  const src=await get("/build-source.json");
  check(src,200,"source provenance");
  const source=await src.json();
  if(source?.source_commit!==V10_SOURCE)throw Error("Visual build source does not match pinned V10");

  const health=await get("/_review/health");
  check(health,200,"health");
  const state=await health.json();
  if(state.mode!=="visual-only"||
     [state.backend,state.commerce,state.notifications,state.mediaPublication].some(x=>x!==false))
    throw Error("The public visual Worker reports commercial or backend capability");

  const js=await get(V10_JS,"HEAD");
  check(js,200,"V10 module");
  if(!js.headers.get("content-type")?.includes("javascript")||
     js.headers.get("x-aquaform-commerce")!=="disabled")
    throw Error("V10 asset missing or incorrectly exposed");

  for(const forbidden of ["/api/commerce/config","/api/commerce/requests","/staff"]){
    const denied=await get(forbidden);
    check(denied,404,"public route "+forbidden);
  }
  return {preview:"Visual V10",source:V10_SOURCE,checks:8,
    commerce:false,staffEndpoint:false,customerIntake:false};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
   console.log(JSON.stringify(await smokeV10(),null,2));
 }catch(err){
   console.error("VISUAL V10 SMOKE FAILED:",String(err?.message||err));
   process.exitCode=1;
 }
}
