import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import worker from "./commerce-worker.mjs";

/** Real SQLite, same SQL migrations and D1-shaped batch transaction behaviour.
 * All identities, external messages, payments and customer records are SYNTHETIC.
 * This is a test of the full Worker routing, not only isolated business functions.
 */
function localD1(){
  const sqlite=new DatabaseSync(":memory:");
  for(const migration of ["0001_commerce.sql","0002_manufacturer_orders.sql",
    "0003_commission_ledger.sql","0004_operations.sql"])
    sqlite.exec(readFileSync(new URL("./migrations/"+migration,import.meta.url),"utf8"));
  const db={
    prepare(sql){
      const statement=sqlite.prepare(sql);
      let params=[];
      const bound={
        bind(...args){params=args;return bound},
        first:async()=>statement.get(...params)??null,
        all:async()=>({results:statement.all(...params)}),
        run:async()=>bound.sync(),
        sync(){
          const r=statement.run(...params);
          return {meta:{changes:r.changes,last_row_id:r.lastInsertRowid}};
        }
      };
      return bound;
    },
    async batch(statements){
      sqlite.exec("BEGIN IMMEDIATE");
      try{
        const result=statements.map(s=>s.sync());
        sqlite.exec("COMMIT");
        return result;
      }catch(error){
        sqlite.exec("ROLLBACK");
        throw error;
      }
    }
  };
  return {sqlite,db};
}
const origin="https://aquaform-stage.test";
const prefix="/api/commerce/admin/requests/";
const ops="/api/commerce/admin/operations";
const comm="/api/commerce/admin/commissions";
function post(path,body,headers={}){
  return new Request(origin+path,{method:"POST",
    headers:{"content-type":"application/json",origin,"CF-Connecting-IP":"203.0.113.7",...headers},body:JSON.stringify(body)});
}
function get(path,headers={}){
  return new Request(origin+path,{headers});
}
async function signedJWT(email,key,env){
  const encode=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
  const now=Math.floor(Date.now()/1000);
  const text=encode({alg:"RS256",kid:"synthetic-jwk",typ:"JWT"})+"."+
    encode({iss:"https://"+env.ACCESS_TEAM_DOMAIN,aud:env.ACCESS_AUD,email,nbf:now-30,exp:now+1800});
  const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(text));
  return text+"."+Buffer.from(signature).toString("base64url");
}
const adminPost=(path,token,body)=>post(path,body,{"Cf-Access-Jwt-Assertion":token});
const adminGet=(path,token)=>get(path,{"Cf-Access-Jwt-Assertion":token});
const send=(path,env,body)=>worker.fetch(post(path,body),env);
const renderStatus=async(r)=>({status:r.status,body:await r.json()});
function design(){
 return {version:3,structure:{family:"statement",canopy:"slim"},
   widthCm:140,depthCm:50,heightCm:55,light:65,mood:"natural",
   options:{waterSystem:"freshwater",standType:"cabinet",finish:"marble",filtration:"canister",
     lighting:"planted",services:"installation",snapCm:5},
   placements:[{id:"p1",assetId:"anubias",x:0,z:0,scale:1,rotationY:0}]};
}

test("complete isolated Stage 5A–5D signed JWT → quote → customer decision → finance → operations",async()=>{
  const {db,sqlite}=localD1();
  const keys=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",
    modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
  const publicKey=await crypto.subtle.exportKey("jwk",keys.publicKey);
  publicKey.kid="synthetic-jwk";
  const savedFetch=globalThis.fetch;
  globalThis.fetch=async url=>{
    if(String(url)==="https://challenges.cloudflare.com/turnstile/v0/siteverify")
      return Response.json({success:true,hostname:"aquaform-stage.test"});
    if(String(url)==="https://aquaform-test.cloudflareaccess.com/cdn-cgi/access/certs")
      return Response.json({keys:[publicKey]});
    throw Error("Unexpected network access during isolated test");
  };
  let limiterAllowed=true;
  const env={DB:db,PUBLIC_RATE_LIMITER:{limit:async()=>({success:limiterAllowed})},
    RATE_LIMIT_SALT:"SYNTHETIC-RANDOM-SALT-ONLY",ENABLE_CUSTOMER_TRACKING:"true",
    BUSINESS_APPROVED:"true",ENABLE_REQUEST_INTAKE:"true",
    ENABLE_CUSTOMER_QUOTE_PORTAL:"true",ENABLE_COMMISSION_OPERATIONS:"true",
    ENABLE_OPERATIONS_WRITES:"true",TURNSTILE_SECRET:"TEST_ONLY",TURNSTILE_SITEKEY:"synthetic-site",
    TURNSTILE_EXPECTED_HOSTNAME:"aquaform-stage.test",PUBLIC_SITE_ORIGIN:origin,
    PRIVACY_POLICY_URL:origin+"/privacy",ACCESS_TEAM_DOMAIN:"aquaform-test.cloudflareaccess.com",
    ACCESS_AUD:"synthetic-access-aud",STAFF_EMAILS:"staff@aquaform.invalid",
    MANUFACTURER_EMAILS:"maker@aquaform.invalid",FINANCE_EMAILS:"finance@aquaform.invalid"};
  const fixture={name:"Synthetic Buyer",email:"synthetic@buyer.invalid",phone:"+233 200 000 000",
    location:"Example City",note:"Synthetic only",design:design(),consent:true,
    consentVersion:"commerce-2026-10-26",turnstileToken:"synthetic-turnstile"};
  try{
    limiterAllowed=false;
    const throttled=await send("/api/commerce/requests",env,fixture);
    assert.equal(throttled.status,429);
    limiterAllowed=true;
    const tokens={
      staff:await signedJWT("staff@aquaform.invalid",keys.privateKey,env),
      maker:await signedJWT("maker@aquaform.invalid",keys.privateKey,env),
      finance:await signedJWT("finance@aquaform.invalid",keys.privateKey,env)
    };
    let r=await worker.fetch(get("/api/commerce/config"),env);
    assert.equal((await r.json()).acceptingRequests,true);
    assert.equal((await worker.fetch(get("/staff"),env)).status,401);
    assert.equal((await worker.fetch(post("/api/commerce/requests",fixture,
      {origin:"https://unrelated.invalid"}),env)).status,403);
    assert.equal((await send("/api/commerce/requests",env,{...fixture,consent:false})).status,422);
    r=await send("/api/commerce/requests",env,fixture);
    assert.equal(r.status,201);
    const {ticket,secret}=await r.json();
    assert.match(ticket,/^AQ-[0-9A-F]{12}$/);
    assert.equal(secret.length,64);
    const row=sqlite.prepare("SELECT * FROM enquiries WHERE ticket=?").get(ticket);
    assert.equal(row.email,fixture.email);
    assert.notEqual(row.token_hash,secret);
    assert.equal(JSON.parse(row.design_json).structure.family,"statement");
    assert.equal((await send("/api/commerce/track",env,
      {ticket,secret:"f".repeat(64)})).status,404);
    const initialTracking=await renderStatus(await send("/api/commerce/track",env,{ticket,secret}));
    assert.equal(initialTracking.status,200);
    assert.equal(initialTracking.body.quoteReady,false);
    assert.equal(initialTracking.body.paymentAvailable,false);
    assert.equal(Object.hasOwn(initialTracking.body,"lastRecordedMilestone"),false);
    r=await worker.fetch(adminGet("/staff",tokens.staff),env);
    assert.equal(r.status,200);
    assert.match(r.headers.get("content-security-policy"),/default-src 'none'/);
    // Stage 32: Access role login MUST NOT confer all customer contact data.
    const getCase=async token=>renderStatus(await worker.fetch(
      adminGet(prefix+ticket,token),env));
    const staffCase=await getCase(tokens.staff);
    const manufacturerCase=await getCase(tokens.maker);
    const financeCase=await getCase(tokens.finance);
    assert.equal(staffCase.status,200);
    assert.equal(staffCase.body.request.email,fixture.email);
    assert.equal(Object.hasOwn(staffCase.body.request,"token_hash"),false);
    assert.equal(manufacturerCase.status,200);
    assert.equal(manufacturerCase.body.request.design_json!==undefined,true);
    for(const view of [manufacturerCase.body.request,financeCase.body.request]){
      for(const field of ["name","email","phone","location","note","token_hash"])
        assert.equal(Object.hasOwn(view,field),false,field);
    }
    assert.equal(Object.hasOwn(financeCase.body.request,"quote_json"),false);
    const makerList=await renderStatus(await worker.fetch(
      adminGet("/api/commerce/admin/requests",tokens.maker),env));
    assert.equal(makerList.status,200);
    assert.equal(Object.hasOwn(makerList.body.requests[0],"name"),false);
    let revision=0;
    let response=await renderStatus(await worker.fetch(adminPost(prefix+ticket+"/status",
      tokens.staff,{revision,status:"reviewing",evidence:""}),env));
    assert.equal(response.status,200);revision++;
    // Real internal product lifecycle and manufacturer separation.
    const product={sku:"AQ-SYNTH-001",name:"Test cabinet concept",family:"statement",
      description:"Not a real catalogue product",
      specification:"Synthetic external materials specification only"};
    assert.equal((await worker.fetch(adminPost("/api/commerce/admin/catalogue",
      tokens.staff,product),env)).status,403);
    assert.equal((await worker.fetch(adminPost("/api/commerce/admin/catalogue",
      tokens.maker,product),env)).status,201);
    assert.equal((await worker.fetch(adminPost("/api/commerce/admin/catalogue/AQ-SYNTH-001/approve",
      tokens.maker,{evidence:"Synthetic signed manufacturing reference",confirmManufacturing:true}),env)).status,200);
    const quote={revision,items:[{description:"Synthetic custom glass and cabinet",quantity:2,unitMinor:155500}],
      deliveryMinor:1500,installationMinor:0,taxMinor:0,validUntil:"2028-12-31",
      manufacturerReference:"SYNTHETIC-QUOTE"};
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/quote",
      tokens.maker,quote),env)).status,403);
    response=await renderStatus(await worker.fetch(adminPost(prefix+ticket+"/quote",
      tokens.staff,quote),env));
    assert.equal(response.status,200);
    assert.equal(response.body.quote.totalMinor,312500);revision++;
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/approve",
      tokens.staff,{revision,approvalReference:"SYNTH-MFG-SIGNOFF"}),env)).status,403);
    // Explicitly add overlapping manufacturer membership for the draft author;
    // a valid signed JWT with both roles must still fail self-approval.
    const originalManufacturerAllowlist=env.MANUFACTURER_EMAILS;
    env.MANUFACTURER_EMAILS+=",staff@aquaform.invalid";
    try{
      assert.equal((await worker.fetch(adminPost(prefix+ticket+"/approve",
        tokens.staff,{revision,approvalReference:"SYNTHETIC-SELF-APPROVAL"}),env)).status,403);
    }finally{env.MANUFACTURER_EMAILS=originalManufacturerAllowlist}
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/approve",tokens.maker,
      {revision,approvalReference:"SYNTH-MFG-SIGNOFF"}),env)).status,200);revision++;
    // Never expose internally approved but undelivered quotes to receipt holders.
    assert.equal((await send("/api/commerce/customer/quote",env,{ticket,secret})).status,404);
    const awaitingDelivery=await renderStatus(await send("/api/commerce/track",env,{ticket,secret}));
    assert.equal(awaitingDelivery.body.quoteReady,false);
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/status",tokens.staff,
      {revision,status:"quoted",evidence:""}),env)).status,422);
    response=await renderStatus(await worker.fetch(adminPost(prefix+ticket+"/issue",tokens.staff,
      {revision,channel:"email",reference:"EXTERNAL-SYNTHETIC-DELIVERY-001"}),env));
    assert.equal(response.status,200);
    const hash=response.body.quoteHash;revision++;
    assert.match(hash,/^[a-f0-9]{64}$/);
    const issued=await renderStatus(await send("/api/commerce/customer/quote",env,{ticket,secret}));
    assert.equal(issued.status,200);assert.equal(issued.body.quote.totalMinor,312500);
    assert.equal(issued.body.window.canAccept,true);
    assert.equal(issued.body.window.paymentAvailable,false);
    assert.equal(issued.body.window.bindingOnlineOrder,false);
    assert.equal(issued.body.window.needsHumanVerification,true);
    assert.equal(Object.hasOwn(issued.body.quote,"email"),false);
    assert.equal((await send("/api/commerce/customer/decision",env,
      {ticket,secret,quoteHash:"0".repeat(64),decision:"accept",acknowledged:true})).status,409);
    assert.equal((await send("/api/commerce/customer/decision",env,
      {ticket,secret,quoteHash:hash,decision:"accept",acknowledged:true})).status,201);
    assert.equal((await send("/api/commerce/customer/decision",env,
      {ticket,secret,quoteHash:hash,decision:"accept",acknowledged:true})).status,409);
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/status",tokens.staff,
      {revision:revision-1,status:"accepted",evidence:"Verified private receipt acceptance"}),env)).status,409);
    assert.equal((await worker.fetch(adminPost(prefix+ticket+"/status",tokens.staff,
      {revision,status:"accepted",evidence:"Verified private receipt acceptance"}),env)).status,200);revision++;
    const nextMilestone=await worker.fetch(adminPost(prefix+ticket+"/milestones",tokens.staff,
      {revision,stage:"materials_reviewed",evidence:"Synthetic materials assessment"}),env);
    assert.equal(nextMilestone.status,201);revision++;
    const tracked=await renderStatus(await send("/api/commerce/track",env,{ticket,secret}));
    assert.equal(tracked.status,200);
    assert.equal(tracked.body.quoteReady,true);
    assert.equal(tracked.body.lastRecordedMilestone,"materials_reviewed");
    assert.equal(tracked.body.milestoneVerifiedForCustomer,false);
    assert.equal(Object.hasOwn(tracked.body,"evidence"),false);

    // Commission based only on an ACTUAL CONTRACT, not a fabricated default rate.
    const contract={reference:"AQ-CONTRACT-TEST",partner:"Synthetic Cabinet Partner",
      basis:"gross_verified_receipts",rateBps:1250,effectiveFrom:"2026-01-01",effectiveTo:"2028-12-31",
      ownerEvidence:"SYNTHETIC signed owner agreement"};
    assert.equal((await worker.fetch(adminPost(comm+"/agreements",tokens.staff,contract),env)).status,403);
    assert.equal((await worker.fetch(adminPost(comm+"/agreements",tokens.finance,contract),env)).status,201);
    assert.equal((await worker.fetch(adminPost(comm+"/agreements/AQ-CONTRACT-TEST/activate",
      tokens.finance,{manufacturerEvidence:"SYNTHETIC manufacturer copy",confirmSignedTerms:true}),env)).status,403);
    assert.equal((await worker.fetch(adminPost(comm+"/agreements/AQ-CONTRACT-TEST/activate",
      tokens.maker,{manufacturerEvidence:"SYNTHETIC manufacturer copy",confirmSignedTerms:true}),env)).status,200);
    const receipt={ticket,kind:"receipt",amountMinor:10000,reference:"SYNTHETIC-RECEIPT-001",
      proof:"Synthetic fake bank record only"};
    response=await renderStatus(await worker.fetch(adminPost(comm+"/events",tokens.finance,receipt),env));
    assert.equal(response.status,201);
    const eventId=response.body.eventId;
    assert.equal((await worker.fetch(adminPost(comm+"/events/"+eventId+"/verify",tokens.finance,
      {manufacturerEvidence:"Synthetic bank verification",confirmBankRecord:true}),env)).status,403);
    response=await renderStatus(await worker.fetch(adminPost(comm+"/events/"+eventId+"/verify",tokens.maker,
      {manufacturerEvidence:"Synthetic bank verification",confirmBankRecord:true}),env));
    assert.equal(response.status,200,JSON.stringify(response.body));
    assert.equal(response.body.commissionMinor,1250);
    assert.equal((await worker.fetch(adminPost(comm+"/events/"+eventId+"/verify",tokens.maker,
      {manufacturerEvidence:"Synthetic bank verification",confirmBankRecord:true}),env)).status,409);
    const refund={ticket,kind:"refund",amountMinor:4000,originalEvent:eventId,
      reference:"SYNTHETIC-REFUND-001",proof:"Synthetic reversal bank evidence"};
    response=await renderStatus(await worker.fetch(adminPost(comm+"/events",tokens.finance,refund),env));
    assert.equal(response.status,201);
    response=await renderStatus(await worker.fetch(adminPost(comm+"/events/"+response.body.eventId+"/verify",
      tokens.maker,{manufacturerEvidence:"Synthetic refund confirmed",confirmBankRecord:true}),env));
    assert.equal(response.status,200);
    assert.equal(response.body.commissionMinor,-500);
    const balance=await renderStatus(await worker.fetch(adminGet(comm+"/summary",tokens.finance),env));
    assert.equal(balance.status,200);assert.equal(balance.body.earnedMinor,750);
    const verifiedFinance=await renderStatus(await worker.fetch(
      adminGet(comm+"/reconciliation",tokens.finance),env));
    assert.equal(verifiedFinance.status,200);
    assert.equal(verifiedFinance.body.internallyReconciled,true);
    assert.equal(verifiedFinance.body.externalBankSettlementConfirmed,false);
    assert.equal(verifiedFinance.body.availableMinor,750);
    response=await renderStatus(await worker.fetch(adminPost(comm+"/payouts",tokens.finance,{
      reference:"SYNTHETIC-PAYOUT-001",proof:"Synthetic outgoing transfer reference",amountMinor:700
    }),env));
    assert.equal(response.status,201);
    const payoutId=response.body.payoutId;
    assert.equal((await worker.fetch(adminPost(comm+"/payouts/"+payoutId+"/confirm",tokens.maker,{
      manufacturerEvidence:"Synthetic matching manufacturer record",confirmBankRecord:true
    }),env)).status,200);

    // Internal operational overview (not customer/website tracking).
    const stats=await renderStatus(await worker.fetch(adminGet(ops+"/summary",tokens.staff),env));
    assert.equal(stats.status,200);assert.equal(stats.body.openEnquiries,1);
    assert.equal(stats.body.outboundDeliveryEnabled,false);
    response=await renderStatus(await worker.fetch(adminPost(ops+"/tasks",tokens.staff,{
      ticket,kind:"review_enquiry",assignee:"manufacturer",dueDate:"2027-01-12",
      details:"Synthetic manufacturer follow-up review"
    }),env));
    assert.equal(response.status,201);
    assert.equal((await worker.fetch(adminPost(ops+"/tasks/"+response.body.id+"/complete",tokens.maker,{
      revision:0,evidence:"Synthetic reviewer approved checklist",confirmComplete:true
    }),env)).status,200);
    const draft=await renderStatus(await worker.fetch(adminPost(ops+"/communications",tokens.staff,{
      ticket,template:"quote_available",channel:"whatsapp",sourceRevision:revision
    }),env));
    assert.equal(draft.status,201);
    assert.match(draft.body.preview,/private enquiry receipt/i);
    assert.equal((await worker.fetch(adminPost(ops+"/communications/"+draft.body.id+"/record",tokens.staff,{
      revision:0,reference:"SYNTHETIC-MANUAL-CONTACT-0001",confirmExternalDelivery:true
    }),env)).status,200);
    const aggregate=await renderStatus(await worker.fetch(adminGet(ops+"/summary",tokens.staff),env));
    assert.equal(aggregate.body.recordedExternalCommunications,1);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM operations_audit").get().n,4);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM commission_ledger").get().n,2);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM enquiries").get().n,1);
  }finally{
    globalThis.fetch=savedFetch;
    sqlite.close();
  }
});

test("production gating and origin checks fail closed with real 0001–0004 SQL",async()=>{
 const {sqlite,db}=localD1();
 try{
  const env={DB:db,PUBLIC_RATE_LIMITER:{limit:async()=>({success:true})},
    RATE_LIMIT_SALT:"SYNTHETIC-RANDOM-SALT-ONLY",ENABLE_REQUEST_INTAKE:"true",TURNSTILE_SITEKEY:"synthetic",
    TURNSTILE_SECRET:"synthetic",TURNSTILE_EXPECTED_HOSTNAME:"aquaform-stage.test",
    PRIVACY_POLICY_URL:origin+"/privacy"};
  for(const config of [env,{...env,BUSINESS_APPROVED:"true"},
    {...env,BUSINESS_APPROVED:"true",PUBLIC_SITE_ORIGIN:"http://aquaform-stage.test"}]){
    const r=await worker.fetch(get("/api/commerce/config"),config);
    assert.equal((await r.json()).acceptingRequests,false);
  }
  assert.equal((await worker.fetch(get("/staff"),env)).status,401);
  const lookup=await send("/api/commerce/customer/quote",env,{ticket:"AQ-123456789ABC",secret:"a".repeat(64)});
  assert.equal(lookup.status,503);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM enquiries").get().n,0);
 }finally{sqlite.close()}
});
