import test from "node:test";
import assert from "node:assert/strict";
import {assessReleaseReadiness,validateEvidence,
  VISUAL_REQUIREMENTS,COMMERCIAL_REQUIREMENTS} from "./launch-gate-stage37.mjs";

const evidenceFor=id=>({requirement:id,status:"verified",
  reference:"QA-ARTIFACT-2026-10-27-"+id,
  reviewer:"Independent QA reviewer",checkedOn:"2026-10-27"});
test("stage37 neither visual nor commercial launches without independent evidence",()=>{
 const visual=assessReleaseReadiness();
 const commerce=assessReleaseReadiness({scope:"commercial"});
 assert.equal(visual.decision,"NO_GO");
 assert.equal(commerce.decision,"NO_GO");
 assert.equal(visual.missing.length,VISUAL_REQUIREMENTS.length);
 assert.equal(commerce.missing.length,COMMERCIAL_REQUIREMENTS.length);
 assert.equal(commerce.customerIntakeEnabled,false);
 assert.equal(commerce.paymentsEnabled,false);
 assert.equal(commerce.activated,false);
});
test("even a fully populated synthetic checklist never activates anything",()=>{
 const simulated=VISUAL_REQUIREMENTS.map(evidenceFor);
 const result=assessReleaseReadiness({evidence:simulated});
 assert.equal(result.decision,"READY_FOR_OWNER_REVIEW");
 assert.deepEqual(result.missing,[]);
 assert.equal(result.activated,false);
 assert.equal(result.customerIntakeEnabled,false);
 assert.equal(result.paymentsEnabled,false);
 assert.match(result.nextAction,/Owner/);
});
test("invalid, duplicate, unknown and expired evidence cannot make GO",()=>{
 const first=evidenceFor("clean_build");
 const duplicated=assessReleaseReadiness({evidence:[first,first]});
 assert.equal(duplicated.decision,"NO_GO");
 assert.equal(duplicated.invalid.length,1);
 for(const bad of [
   {...first,checkedOn:"2026-02-30"},{...first,checkedOn:"2040-01-01"},
   {...first,status:"planned"},{...first,reference:""},null]){
   assert.equal(validateEvidence(bad,"clean_build"),false);
 }
 assert.throws(()=>assessReleaseReadiness({scope:"any"}),/scope/);
});
test("the commercial checklist is strictly larger than visual preview",()=>{
 assert.equal(COMMERCIAL_REQUIREMENTS.length>VISUAL_REQUIREMENTS.length,true);
 for(const name of VISUAL_REQUIREMENTS)
   assert.equal(COMMERCIAL_REQUIREMENTS.includes(name),true);
 assert.equal(COMMERCIAL_REQUIREMENTS.includes("owner_launch_authorization"),true);
});
