/**
 * Stage 36: zero-Actions, locally runnable, fail-closed source/preflight audit.
 * Checks source invariants, NOT actual TypeScript, test, Vite or physical QA.
 * A later complete build may be audited with --dist, but never deployed here.
 */
import {readFileSync,existsSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {auditManualWorkflows} from "./runnerless-verify.mjs";
import {planVisualRelease} from "./prepare-direct-release.mjs";

const ROOT=resolve(fileURLToPath(new URL("..",import.meta.url)));
const read=(root,path)=>readFileSync(join(root,path),"utf8");
const requiredTestFiles=[
  "server/security-stage32.test.mjs",
  "server/security-stage41.test.mjs",
  "server/quote-lifecycle-stage33.test.mjs",
  "server/customer-tracking-stage34.test.mjs",
  "server/reconciliation-stage35.test.mjs",
  "server/launch-gate-stage37.test.mjs",
  "server/intake-privacy-acceptance.test.mjs",
  "server/commerce-integration.test.mjs",
  "scripts/release-preflight-stage36.test.mjs"
];
export function checkOfflineSource(root=ROOT,{dist=false,revision=null,label=null}={}){
  const checks=[];
  function check(id,fn){
    try{const accepted=fn()===true;
      checks.push({id,passed:accepted,reason:accepted?"verified":"Failed requirement"})}
    catch(error){checks.push({id,passed:false,reason:String(error?.message||error).slice(0,180)})}
  }
  check("github_actions_manual_only",()=>auditManualWorkflows(root).every(x=>x.manualOnly));
  check("review_pages_noindex",()=>["index.html","collection/index.html","privacy/index.html"].every(p=>{
    const html=read(root,p);return /name="robots"[^>]*noindex/.test(html)
      && /name="description"/.test(html)
      && /name="viewport"/.test(html)
  }));
  check("only_noncommercial_visual_worker",()=>{
    const worker=read(root,"deploy/cloudflare/visual-review-worker.js");
    return worker.includes('path==="/privacy/"')&&worker.includes('"/api"')&&
      worker.includes('"/staff"')&&worker.includes('["GET","HEAD"]')&&
      worker.includes('noindex, nofollow')&&
      worker.includes('return respond(null,308,')&&!worker.includes("env.COMMERCE");
  });
  check("three_vite_entries",()=>{
    const config=read(root,"vite.config.ts");
    return ["index.html","collection/index.html","privacy/index.html"].every(p=>
      config.includes(':"'+p+'"'));
  });
  check("qa_scripts_registered",()=>{
    const pkg=JSON.parse(read(root,"package.json"));
    return pkg.scripts?.build?.includes("tsc --noEmit")&&
      pkg.scripts?.test?.includes("vitest run")&&
      pkg.scripts?.["qa:offline"]?.includes("--build")&&
      requiredTestFiles.every(p=>existsSync(join(root,p))&&
        (p.includes("scripts/")?pkg.scripts["qa:runnerless"].includes(p):
          pkg.scripts.test.includes(p)));
  });
  check("commerce_staging_no_automatic_activation",()=>{
    const backend=read(root,"server/commerce-worker.mjs");
    return backend.includes('env.BUSINESS_APPROVED==="true"')&&
      backend.includes('ENABLE_CUSTOMER_QUOTE_PORTAL')&&
      backend.includes('ENABLE_REQUEST_INTAKE')&&
      backend.includes('ENABLE_COMMISSION_OPERATIONS')&&
      backend.includes('authorizeStaff(request,env)');
  });
  if(dist){
    check("clean_dist_and_immutable_manifest",()=>{
      if(typeof revision!=="string"||typeof label!=="string")return false;
      const plan=planVisualRelease(join(root,"dist"),revision,label);
      return plan.mode==="visual-only"&&plan.assets.length>=3&&
        plan.assets.some(a=>a.path==="privacy/index.html");
    });
  }
  return {scope:dist?"static_bundle_preflight":"source_invariants_only",
    passed:checks.every(x=>x.passed),checks,
    typesChecked:false,unitSuiteExecuted:false,browserQaExecuted:false,
    androidQaExecuted:false,cloudflareChanged:false,
    note:"This audit is NOT equivalent to npm run check, npm test, a completed build, independent asset readback or a device acceptance."};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [flag,revision,label]=process.argv.slice(2);
  if(!["--source","--dist"].includes(flag))throw Error("Use --source or --dist <commit-sha> <v-number>");
  const result=checkOfflineSource(ROOT,{dist:flag==="--dist",revision,label});
  console.log(JSON.stringify(result,null,2));
  if(!result.passed)process.exitCode=1;
}
