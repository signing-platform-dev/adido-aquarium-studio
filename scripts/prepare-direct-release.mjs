/**
 * AQUAFORM static-preview release manifest builder. It runs in a local Node
 * runtime, makes NO network request, and consumes ZERO GitHub Actions minutes.
 * Upload reviewed KV text values using the connected Cloudflare API separately.
 * NEVER use this for the D1-backed private commerce Worker.
 */
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {resolve,relative,join,extname,dirname} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const ALLOWED_TYPES=new Set([".html",".js",".css",".json"]);
export const RELEASE_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
function textFiles(dir,root=dir){
  return readdirSync(dir,{withFileTypes:true}).flatMap(node=>{
    const full=join(dir,node.name);
    if(node.isDirectory())return textFiles(full,root);
    if(!node.isFile())throw Error("Non-file output found: "+node.name);
    return [relative(root,full).replace(/\\/g,"/")];
  });
}
export function gitBlobSha1(bytes){
  return createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0"))
    .update(bytes).digest("hex");
}
/** Build a content-provenance plan without activating any Cloudflare manifest. */
export function planVisualRelease(dist,revision,label){
  if(!/^[a-f0-9]{40}$/.test(revision))throw Error("Release revision must be a Git commit SHA");
  if(!/^v\d+$/.test(label))throw Error("Release label must be v<number>");
  const files=textFiles(dist);
  if(!files.includes("index.html")||!files.includes("collection/index.html")||!files.includes("privacy/index.html"))
    throw Error("All three AQUAFORM preview pages must exist in the Vite build");
  for(const name of files){
    const routeAllowed=name==="index.html"||name==="collection/index.html"||
      name==="privacy/index.html"||name==="build-source.json"||name==="asset-manifest.json"||
      (name.startsWith("assets/")&&!name.slice(7).includes("/"));
    if(!routeAllowed||!ALLOWED_TYPES.has(extname(name))||
       name.startsWith(".")||name.includes("/."))
      throw Error("Unsupported or hidden public asset; check permissions: "+name);
  }
  const assets=files.map(path=>{
    const bytes=readFileSync(resolve(dist,path));
    if(!Buffer.from(bytes.toString("utf8"),"utf8").equals(bytes))
      throw Error("Non-UTF8 public file cannot be served through the text-only KV Worker: "+path);
    return {path,kvKey:"review/"+revision+"/"+path,bytes:bytes.length,
      gitBlobSha1:gitBlobSha1(bytes),
      sha256:createHash("sha256").update(bytes).digest("hex")};
  }).sort((a,b)=>a.path.localeCompare(b.path));
  for(const path of ["index.html","collection/index.html","privacy/index.html"]){
    const html=readFileSync(resolve(dist,path),"utf8");
    for(const m of html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g)){
      const linked=m[1].slice(1).split(/[?#]/)[0];
      if(!assets.some(a=>a.path===linked))throw Error("Missing referenced Vite asset "+linked);
    }
  }
  return {mode:"visual-only",revision,label,manifestKey:"review/"+label+"-active-manifest",
    manifest:{revision,paths:assets.map(a=>a.path)},assets};
}
function gitVersion(root){
  const status=execFileSync("git",["status","--porcelain"],{cwd:root,encoding:"utf8"}).trim();
  if(status)throw Error("Source checkout is dirty; commit and review all changes before release");
  return execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [revision,label]=process.argv.slice(2);
    if(!revision||!label)throw Error("Usage: node scripts/prepare-direct-release.mjs <git-sha> <v-number>");
    const actual=gitVersion(RELEASE_ROOT);
    if(actual!==revision)throw Error("Requested build revision differs from clean Git HEAD");
    const dir=resolve(RELEASE_ROOT,"dist");
    // The last local build must have completed successfully BEFORE this step.
    writeFileSync(join(dir,"build-source.json"),JSON.stringify({source_commit:revision})+"\n");
    const plan=planVisualRelease(dir,revision,label);
    const out=resolve(RELEASE_ROOT,".runnerless/release-plan.json");
    mkdirSync(dirname(out),{recursive:true});
    writeFileSync(out,JSON.stringify(plan,null,2)+"\n");
    console.log(JSON.stringify({output:out,label,revision,files:plan.assets.length,
      note:"No Cloudflare upload made. Verify source/tests; publish via Cloudflare and only then activate manifest."},null,2));
  }catch(err){console.error("DIRECT RELEASE PREPARATION FAILED:",String(err?.message||err));process.exitCode=1;}
}
