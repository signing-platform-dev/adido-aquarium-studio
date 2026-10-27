import test from "node:test";
import assert from "node:assert/strict";
import {safePublicIntakeError} from "./public-intake-errors-stage41.mjs";
import {authorizeStaff} from "./commerce-worker.mjs";
import worker from "./commerce-worker.mjs";

test("Stage41: public intake error contract never reflects database/internal diagnostics",()=>{
  const cases=[
    [new SyntaxError("Unexpected token secret"),400,"Invalid JSON"],
    [new Error("Request body too large"),413,"Request body too large"],
    [new Error("JSON request required"),415,"JSON request required"],
    [new Error("Contact fields are incomplete"),422,"Contact fields are incomplete"],
    [new Error("Explicit data-processing consent is required"),422,"Explicit data-processing consent is required"],
    [new Error("Aquarium design is invalid"),422,"Aquarium design is invalid"],
    [new Error("SQLITE_CONSTRAINT_UNIQUE: UNIQUE constraint failed: enquiries.ticket"),409,"Please retry"],
    [new Error("D1 binding secret-abc; SELECT * FROM enquiries"),503,"Request service temporarily unavailable"],
    [new Error("raw private customer phone: 00000000"),503,"Request service temporarily unavailable"],
    [new TypeError("Cannot read properties of undefined (reading 'token_hash')"),503,"Request service temporarily unavailable"],
    [{message:"database credentials"},503,"Request service temporarily unavailable"],
    [null,503,"Request service temporarily unavailable"]
  ];
  for(const [err,status,message] of cases){
    const safe=safePublicIntakeError(err);
    assert.deepEqual(safe,{status,message});
    assert.equal(JSON.stringify(safe).includes("secret-abc"),false);
    assert.equal(JSON.stringify(safe).includes("token_hash"),false);
  }
});
test("Stage41: oversized and malformed Access tokens fail before JWKS networking",async()=>{
  const env={ACCESS_TEAM_DOMAIN:"synthetic.cloudflareaccess.com",ACCESS_AUD:"synthetic-aud"};
  const request=token=>new Request("https://private.invalid/staff",{
    headers:{"Cf-Access-Jwt-Assertion":token}
  });
  for(const token of [
    "A".repeat(8193),
    "A".repeat(4097)+".e30.c2ln",
    "not-a-jwt",
    "..",
    ["eyJhbGciOiJSUzI1NiIsImtpZCI6IiJ9","e30","eA"].join(".")
  ])assert.equal(await authorizeStaff(request(token),env),null);
});
test("Stage41: commercial intake stays closed without business authority",async()=>{
  const request=new Request("https://public.invalid/api/commerce/requests",{
    method:"POST",headers:{"content-type":"application/json",origin:"https://public.invalid"},
    body:JSON.stringify({name:"Synthetic",consent:true})
  });
  const response=await worker.fetch(request,{BUSINESS_APPROVED:"false",ENABLE_REQUEST_INTAKE:"false"});
  assert.equal(response.status,503);
  assert.equal((await response.json()).error,"Online requests are not yet open");
});
