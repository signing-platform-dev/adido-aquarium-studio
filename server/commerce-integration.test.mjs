import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import worker from "./commerce-worker.mjs";

/** Real SQLite tests of the complete Stage 5A state machine against a D1-shaped adapter.
 * No user data, Cloudflare network or manufacturer approvals are used.
 */
function d1TestDatabase(){
  const sqlite=new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("./migrations/0001_commerce.sql",import.meta.url),"utf8"));
  const db={
    prepare(sql){
      const params=[];
      const execute=(method)=>{
        const statement=sqlite.prepare(sql);
        if(method==="first")return statement.get(...params)??null;
        if(method==="all")return {results:statement.all(...params)};
        const r=statement.run(...params);
        return {meta:{changes:r.changes,last_row_id:r.lastInsertRowid}};
      };
      const query={
        bind(...xs){params.push(...xs);return query},
        first(){return Promise.resolve(execute("first"))},
        all(){return Promise.resolve(execute("all"))},
        run(){return Promise.resolve(execute("run"))}
      };
      return query;
    }
  };
  return {sqlite,db};
}
const origin="https://aquaform-stage.test";
const adminPath="/api/commerce/admin/requests/";
const defaults=()=>({
  version:3,structure:{family:"statement",canopy:"slim"},
  widthCm:140,depthCm:50,heightCm:55,light:65,mood:"natural",
  options:{waterSystem:"freshwater",standType:"cabinet",finish:"marble",
    filtration:"canister",lighting:"planted",services:"installation",snapCm:5},
  placements:[{id:"p1",assetId:"anubias",x:0,z:0,scale:1,rotationY:0}]
});
function request(path,body,extraHeaders={}){
  return new Request(origin+path,{method:"POST",headers:{
    "content-type":"application/json","origin":origin,...extraHeaders
  },body:JSON.stringify(body)});
}
const send=async(path,body,env,headers)=>worker.fetch(request(path,body,headers),env);
async function signedAccess(email,key,config){
  const header={alg:"RS256",kid:"test-signing-key",typ:"JWT"};
  const claims={iss:"https://"+config.ACCESS_TEAM_DOMAIN,aud:config.ACCESS_AUD,
    email,nbf:Math.floor(Date.now()/1000)-30,exp:Math.floor(Date.now()/1000)+3600};
  const encode=value=>Buffer.from(JSON.stringify(value)).toString("base64url");
  const data=encode(header)+"."+encode(claims);
  const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(data));
  return data+"."+Buffer.from(sig).toString("base64url");
}
function staffRequest(path,jwt){
  return new Request(origin+path,{headers:{"Cf-Access-Jwt-Assertion":jwt}});
}
function staffPost(path,jwt,body){
  return request(path,body,{"Cf-Access-Jwt-Assertion":jwt});
}

test("real SQLite-backed enquiry → manufacturer quote → acceptance flow, isolated synthetic data",async()=>{
  const {sqlite,db}=d1TestDatabase();
  const keys=await crypto.subtle.generateKey(
    {name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},
    true,["sign","verify"]
  );
  const publicKey=await crypto.subtle.exportKey("jwk",keys.publicKey);
  publicKey.kid="test-signing-key";
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async url=>{
    const dest=String(url);
    if(dest==="https://challenges.cloudflare.com/turnstile/v0/siteverify")
      return Response.json({success:true,hostname:"aquaform-stage.test"});
    if(dest==="https://aquaform-test.cloudflareaccess.com/cdn-cgi/access/certs")
      return Response.json({keys:[publicKey]});
    throw Error("Network escape during isolated test: "+dest);
  };
  const env={DB:db,ENABLE_REQUEST_INTAKE:"true",BUSINESS_APPROVED:"true",
    TURNSTILE_SECRET:"TEST_ONLY",TURNSTILE_SITEKEY:"site-test",
    TURNSTILE_EXPECTED_HOSTNAME:"aquaform-stage.test",
    PRIVACY_POLICY_URL:origin+"/privacy",PUBLIC_SITE_ORIGIN:origin,
    ACCESS_TEAM_DOMAIN:"aquaform-test.cloudflareaccess.com",ACCESS_AUD:"test-aud",
    STAFF_EMAILS:"admin@aquaform.invalid",MANUFACTURER_EMAILS:"maker@aquaform.invalid",
    FINANCE_EMAILS:""};
  const data={name:"Example Buyer",email:"buyer@example.invalid",phone:"+233 200 000 000",
    location:"Accra",note:"Staging synthetic record",design:defaults(),
    consent:true,consentVersion:"commerce-2026-10-26",turnstileToken:"test-token"};
  try{
    const config=await worker.fetch(new Request(origin+"/api/commerce/config"),env);
    assert.equal((await config.json()).acceptingRequests,true);
    const noOrigin=await worker.fetch(new Request(origin+"/api/commerce/requests",{
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)
    }),env);
    assert.equal(noOrigin.status,403);
    const wrongOrigin=await send("/api/commerce/requests",data,env,{"origin":"https://other.invalid"});
    assert.equal(wrongOrigin.status,403);
    const missingConsent=await send("/api/commerce/requests",{...data,consent:false},env);
    assert.equal(missingConsent.status,422);
    const created=await send("/api/commerce/requests",data,env);
    assert.equal(created.status,201);
    const {ticket,secret}=await created.json();
    assert.match(ticket,/^AQ-[A-F0-9]{12}$/);
    assert.match(secret,/^[0-9a-f]{64}$/);
    const row=sqlite.prepare("SELECT * FROM enquiries WHERE ticket=?").get(ticket);
    assert.equal(row.name,data.name);
    assert.notEqual(row.token_hash,secret);
    assert.equal(JSON.parse(row.design_json).structure.family,"statement");
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM audit_log").get().n,1);
    const noAccess=await worker.fetch(new Request(origin+"/staff"),env);
    assert.equal(noAccess.status,401);
    const badTracking=await send("/api/commerce/track",{ticket,secret:"0".repeat(64)},env);
    assert.equal(badTracking.status,404);
    const goodTracking=await send("/api/commerce/track",{ticket,secret},env);
    assert.equal(goodTracking.status,200);
    const tracked=await goodTracking.json();
    assert.equal(tracked.status,"new");
    assert.equal(tracked.quoteReady,false);
    assert.equal(Object.hasOwn(tracked,"email"),false);
    const staffJwt=await signedAccess("admin@aquaform.invalid",keys.privateKey,env);
    const makerJwt=await signedAccess("maker@aquaform.invalid",keys.privateKey,env);
    const staffUI=await worker.fetch(staffRequest("/staff",staffJwt),env);
    assert.equal(staffUI.status,200);
    assert.match(staffUI.headers.get("content-security-policy"),/default-src 'none'/);
    let revision=0;
    let result=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision,status:"reviewing",evidence:""}),env);
    assert.equal(result.status,200);revision++;
    const draft={revision,items:[{description:"Synthetic cabinet quote - test only",quantity:2,unitMinor:155500}],
      deliveryMinor:1500,installationMinor:0,taxMinor:0,validUntil:"2028-12-31"};
    const makerDraft=await worker.fetch(staffPost(adminPath+ticket+"/quote",makerJwt,draft),env);
    assert.equal(makerDraft.status,403);
    result=await worker.fetch(staffPost(adminPath+ticket+"/quote",staffJwt,draft),env);
    assert.equal(result.status,200);
    assert.equal((await result.json()).quote.totalMinor,312500);revision++;
    const staffApproval=await worker.fetch(staffPost(adminPath+ticket+"/approve",staffJwt,
      {revision,approvalReference:"synthetic-proof-123"}),env);
    assert.equal(staffApproval.status,403);
    result=await worker.fetch(staffPost(adminPath+ticket+"/approve",makerJwt,
      {revision,approvalReference:"synthetic-proof-123"}),env);
    assert.equal(result.status,200);revision++;
    const untrustedSkip=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision,status:"completed",evidence:""}),env);
    assert.equal(untrustedSkip.status,422);
    result=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision,status:"quoted",evidence:""}),env);
    assert.equal(result.status,200);revision++;
    const stale=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision:revision-1,status:"accepted",evidence:"synthetic email acceptance"}),env);
    assert.equal(stale.status,409);
    const noAcceptance=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision,status:"accepted",evidence:""}),env);
    assert.equal(noAcceptance.status,422);
    result=await worker.fetch(staffPost(adminPath+ticket+"/status",staffJwt,
      {revision,status:"accepted",evidence:"synthetic email acceptance"}),env);
    assert.equal(result.status,200);
    const approvedTracking=await send("/api/commerce/track",{ticket,secret},env);
    assert.equal((await approvedTracking.json()).quoteReady,true);
    const audit=sqlite.prepare("SELECT action FROM audit_log ORDER BY id").all();
    assert.deepEqual(audit.map(r=>r.action),["requested","status:reviewing","draft_quote",
      "manufacturer_approved","status:quoted","status:accepted"]);
  }finally{
    globalThis.fetch=oldFetch;
    sqlite.close();
  }
});

test("staging remains closed if business approval or site origin is missing",async()=>{
  const {sqlite,db}=d1TestDatabase();
  const base={DB:db,ENABLE_REQUEST_INTAKE:"true",TURNSTILE_SITEKEY:"test",
    TURNSTILE_SECRET:"test",TURNSTILE_EXPECTED_HOSTNAME:"aquaform-stage.test",
    PRIVACY_POLICY_URL:origin+"/privacy"};
  try{
    let res=await worker.fetch(new Request(origin+"/api/commerce/config"),base);
    assert.equal((await res.json()).acceptingRequests,false);
    res=await worker.fetch(new Request(origin+"/api/commerce/config"),{...base,BUSINESS_APPROVED:"true"});
    assert.equal((await res.json()).acceptingRequests,false);
    res=await worker.fetch(new Request(origin+"/api/commerce/config"),{
      ...base,PUBLIC_SITE_ORIGIN:"http://aquaform-stage.test",BUSINESS_APPROVED:"true"});
    assert.equal((await res.json()).acceptingRequests,false);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM enquiries").get().n,0);
  }finally{sqlite.close();}
});
