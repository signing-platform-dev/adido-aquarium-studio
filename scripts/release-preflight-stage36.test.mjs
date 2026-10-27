import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,cpSync,rmSync,readFileSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname,join} from "node:path";
import {ROOT} from "./runnerless-verify.mjs";
import {checkOfflineSource} from "./release-preflight-stage36.mjs";

function fixture(fn){
 const temp=mkdtempSync(join(tmpdir(),"aqua-stage36-"));
 const paths=[
  "index.html","collection/index.html","privacy/index.html",
  "deploy/cloudflare/visual-review-worker.js","vite.config.ts",
  "package.json","server/commerce-worker.mjs",
  "server/security-stage32.test.mjs","server/quote-lifecycle-stage33.test.mjs",
  "server/customer-tracking-stage34.test.mjs","server/reconciliation-stage35.test.mjs",
  "server/intake-privacy-acceptance.test.mjs",
  "server/launch-gate-stage37.test.mjs","server/commerce-integration.test.mjs",
  "scripts/release-preflight-stage36.test.mjs"
 ];
 try{
   for(const path of paths){
     mkdirSync(dirname(join(temp,path)),{recursive:true});
     cpSync(join(ROOT,path),join(temp,path));
   }
   cpSync(join(ROOT,".github","workflows"),join(temp,".github","workflows"),{recursive:true});
   return fn(temp);
 }finally{rmSync(temp,{recursive:true,force:true})}
}
test("stage36 complete source preflight is zero Actions and explicitly not a build",()=>{
 const state=checkOfflineSource();
 assert.equal(state.scope,"source_invariants_only");
 assert.equal(state.passed,true,JSON.stringify(state.checks.filter(x=>!x.passed)));
 assert.equal(state.unitSuiteExecuted,false);
 assert.equal(state.typesChecked,false);
 assert.equal(state.androidQaExecuted,false);
 assert.equal(state.cloudflareChanged,false);
});
test("privacy de-indexing and workflow-trigger regressions fail closed",()=>{
 fixture(root=>{
   const page=join(root,"privacy/index.html");
   writeFileSync(page,readFileSync(page,"utf8").replace("noindex","index"));
   const result=checkOfflineSource(root);
   assert.equal(result.passed,false);
   assert.equal(result.checks.find(x=>x.id==="review_pages_noindex").passed,false);
 });
 fixture(root=>{
   const workflow=join(root,".github","workflows","unsafe-stage36.yml");
   writeFileSync(workflow,"name: Unsafe\non: [push]\njobs:\n  example:\n    runs-on: ubuntu-latest\n");
   const result=checkOfflineSource(root);
   assert.equal(result.passed,false);
   assert.equal(result.checks.find(x=>x.id==="github_actions_manual_only").passed,false);
 });
});
test("stage36 requires an actual immutable build, not a self-declared pass",()=>{
 const report=checkOfflineSource(ROOT,{dist:true,revision:"a".repeat(40),label:"v16"});
 assert.equal(report.passed,false);
 assert.equal(report.checks.find(x=>x.id==="clean_dist_and_immutable_manifest").passed,false);
});
