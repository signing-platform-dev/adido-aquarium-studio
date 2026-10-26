import test from "node:test";
import assert from "node:assert/strict";
import {validateDesign,validateRequest,calculateDraftQuote,assertTransition,MOVES} from "./commerce-model.mjs";
import worker,{authorizeStaff} from "./commerce-worker.mjs";

const design=()=>({version:2,widthCm:100,depthCm:45,heightCm:50,mood:"natural",light:70,
  placements:[{id:"p1",assetId:"fern",x:0,z:0,rotationY:0,scale:1}],
  options:{waterSystem:"freshwater",standType:"metal",finish:"black",
    filtration:"canister",lighting:"planted",services:"delivery",snapCm:5}});
const enquiry=()=>({name:"Sample Buyer",email:"buyer@example.com",phone:"+233 202 000 000",
  location:"Accra, Ghana",note:"Near the window",design:design(),
  consent:true,consentVersion:"commerce-2026-10-26"});

test("valid v2 aquarium design is accepted and original design remains unchanged",()=>{
  const d=design();assert.equal(validateDesign(d),true);
  const result=validateRequest({...enquiry(),design:d});
  assert.equal(result.location,"Accra, Ghana");
  assert.equal(JSON.parse(result.design).placements.length,1);
  assert.deepEqual(d,design());
});
test("rejects missing consent or invalid contact",()=>{
  assert.throws(()=>validateRequest({...enquiry(),consent:false}),/consent/);
  assert.throws(()=>validateRequest({...enquiry(),email:"wrong"}),/Contact/);
  assert.throws(()=>validateRequest({...enquiry(),phone:"x"}),/Contact/);
});
test("design must not be out of engineering-preview bounds or have unknown assets",()=>{
  assert.equal(validateDesign({...design(),widthCm:1000}),false);
  assert.equal(validateDesign({...design(),placements:[{...design().placements[0],assetId:"unauthorised"}]}),false);
  assert.equal(validateDesign({...design(),placements:[design().placements[0],design().placements[0]]}),false);
  assert.equal(validateDesign({...design(),options:{...design().options,filtration:"imaginary"}}),false);
});
test("currency quote arithmetic uses integer minor units, never float money",()=>{
  const result=calculateDraftQuote({items:[{description:"Manufacturer build",quantity:2,unitMinor:157550}],
    deliveryMinor:1500,installationMinor:2000,taxMinor:0,validUntil:"2027-12-20"});
  assert.equal(result.totalMinor,318600);
  assert.equal(result.currency,"GHS");
  assert.equal(result.items[0].lineMinor,315100);
});
test("invalid quote amounts and wrong expiry formats are refused",()=>{
  const basics={items:[{description:"Tank",quantity:1,unitMinor:10000}],validUntil:"2027-12-20"};
  assert.throws(()=>calculateDraftQuote({...basics,taxMinor:-2}),/Invalid charge/);
  assert.throws(()=>calculateDraftQuote({...basics,items:[{description:"Tank",quantity:1,unitMinor:1.9}]}),/Invalid quote/);
  assert.throws(()=>calculateDraftQuote({...basics,validUntil:"not-a-date"}),/expiry/);
});
test("state machine cannot skip stages, claim approval or silently accept a customer",()=>{
  assert.equal(MOVES.new.includes("quoted"),false);
  assert.throws(()=>assertTransition("new","completed",true,""),/Invalid status/);
  assert.throws(()=>assertTransition("reviewing","quoted",false,""),/Manufacturer approval/);
  assert.throws(()=>assertTransition("quoted","accepted",true,""),/acceptance/);
  assert.equal(assertTransition("quoted","accepted",true,"Email confirmation 2026-10-26"),true);
  assert.throws(()=>assertTransition("reviewing","closed",false,""),/closure/);
});
test("public API fails closed without D1/Turnstile/privacy policy",async()=>{
  const request=new Request("https://aquaform.example/api/commerce/config");
  const response=await worker.fetch(request,{ENABLE_REQUEST_INTAKE:"true"});
  assert.equal((await response.json()).acceptingRequests,false);
  const bad=await worker.fetch(new Request("https://aquaform.example/api/commerce/requests",{
    method:"POST",headers:{"Content-Type":"application/json","Origin":"https://aquaform.example"},
    body:JSON.stringify({...enquiry(),turnstileToken:"abc"})}),{});
  assert.equal(bad.status,503);
});
test("cross-site requests are rejected before contact data is collected",async()=>{
  const response=await worker.fetch(new Request("https://aquaform.example/api/commerce/requests",{
    method:"POST",headers:{"Content-Type":"application/json","Origin":"https://malicious.example"},
    body:JSON.stringify({...enquiry(),turnstileToken:"abc"})}),{
      DB:{},ENABLE_REQUEST_INTAKE:"true",TURNSTILE_SITEKEY:"site",TURNSTILE_SECRET:"secret",
      PRIVACY_POLICY_URL:"https://aquaform.example/privacy",TURNSTILE_EXPECTED_HOSTNAME:"aquaform.example",PUBLIC_SITE_ORIGIN:"https://aquaform.example",BUSINESS_APPROVED:"true",
      RATE_LIMIT_SALT:"SYNTHETIC-RANDOM-SALT-ONLY",PUBLIC_RATE_LIMITER:{limit:async()=>({success:true})}});
  assert.equal(response.status,403);
});
test("staff endpoint rejects unauthenticated access, regardless of roles configured",async()=>{
  const env={STAFF_EMAILS:"admin@example.com",MANUFACTURER_EMAILS:"builder@example.com",DB:{}};
  assert.equal(await authorizeStaff(new Request("https://aquaform.example/staff"),env),null);
  const response=await worker.fetch(new Request("https://aquaform.example/staff"),env);
  assert.equal(response.status,401);
});
