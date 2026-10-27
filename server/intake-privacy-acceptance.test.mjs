import test from "node:test";
import assert from "node:assert/strict";
import {intakeReady} from "./commerce-worker.mjs";

const origin="https://aquaform-acceptance.invalid";
const permitted={
  DB:{prepare(){throw Error("No database access expected")}},
  BUSINESS_APPROVED:"true",
  ENABLE_REQUEST_INTAKE:"true",
  TURNSTILE_SITEKEY:"test-public-key",
  TURNSTILE_SECRET:"test-private-key",
  TURNSTILE_EXPECTED_HOSTNAME:"aquaform-acceptance.invalid",
  PRIVACY_POLICY_URL:origin+"/privacy/",
  PUBLIC_SITE_ORIGIN:origin+"/",
  PUBLIC_RATE_LIMITER:{limit:async()=>({success:true})},
  RATE_LIMIT_SALT:"SYNTHETIC-NONPROD-SALT-0123456789"
};
test("acceptance: valid synthetic same-origin privacy notice is required",()=>{
  const url=origin+"/api/commerce/requests";
  assert.equal(intakeReady(permitted,url),true);
  for(const invalid of [
    "https://unverified-policy.invalid/privacy/",
    origin+"/",
    origin+"/privacy/?visitor=test",
    origin+"/privacy/#secret",
    "http://aquaform-acceptance.invalid/privacy/",
    "https://attacker.invalid@unverified-policy.invalid/privacy/"
  ]){
    assert.equal(intakeReady({...permitted,PRIVACY_POLICY_URL:invalid},url),false,invalid);
  }
  assert.equal(intakeReady(permitted,"https://attacker.invalid/api/commerce/requests"),false);
});
test("acceptance: preview-only and incomplete launch flags cannot intake PII",()=>{
  const url=origin+"/api/commerce/requests";
  for(const key of ["BUSINESS_APPROVED","ENABLE_REQUEST_INTAKE"]){
    assert.equal(intakeReady({...permitted,[key]:"false"},url),false);
    assert.equal(intakeReady({...permitted,[key]:undefined},url),false);
  }
  assert.equal(intakeReady({...permitted,PUBLIC_RATE_LIMITER:undefined},url),false);
  assert.equal(intakeReady({...permitted,TURNSTILE_SECRET:undefined},url),false);
});
