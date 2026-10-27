import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {authorizeStaff, intakeReady} from './commerce-worker.mjs';

const origin='https://aquarium-private-staging.invalid';
const accessDomain='synthetic-adido.cloudflareaccess.com';
const audience='synthetic-aquarium-access-aud';
const email='staff@adido.invalid';

function baseEnv() {
  // The private Worker is protected at the Cloudflare edge, with NO public URL.
  // This simulation exercises the Worker defense-in-depth, not live Cloudflare Access.
  return {
    ACCESS_TEAM_DOMAIN:accessDomain,
    ACCESS_AUD:audience,
    STAFF_EMAILS:email,
    MANUFACTURER_EMAILS:'',
    FINANCE_EMAILS:'',
    DB:{},
    BUSINESS_APPROVED:'false',
    ENABLE_REQUEST_INTAKE:'false',
    ENABLE_CUSTOMER_TRACKING:'false',
    ENABLE_CUSTOMER_QUOTE_PORTAL:'false',
    ENABLE_COMMISSION_OPERATIONS:'false',
    ENABLE_OPERATIONS_WRITES:'false'
  };
}

function request(path, token, method='GET') {
  return new Request(origin+path,{method,headers:token?{'Cf-Access-Jwt-Assertion':token}:{}});
}
function encode(data) {return Buffer.from(JSON.stringify(data)).toString('base64url')}
async function createFixture() {
  const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',
    modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const pub=await crypto.subtle.exportKey('jwk',keys.publicKey);
  pub.kid='synthetic-only-kid';
  return {
    publicKey:pub,
    async issue(overrides={},header={}) {
      const now=Math.floor(Date.now()/1000);
      const h=encode({alg:'RS256',typ:'JWT',kid:pub.kid,...header});
      const p=encode({iss:'https://'+accessDomain,aud:audience,email,nbf:now-60,exp:now+1200,...overrides});
      const data=h+'.'+p;
      const raw=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(data));
      return data+'.'+Buffer.from(raw).toString('base64url');
    }
  };
}

async function withJWKS(fixture, run) {
  const original=globalThis.fetch;
  globalThis.fetch=async url=>{
    if(String(url)==='https://'+accessDomain+'/cdn-cgi/access/certs')
      return Response.json({keys:[fixture.publicKey]});
    throw Error('Unapproved external call in synthetic Access test');
  };
  try {return await run()} finally {globalThis.fetch=original}
}

test('no verified Cloudflare Access token cannot read staff or administrative APIs', async()=>{
  const env=baseEnv();
  assert.equal((await worker.fetch(request('/staff'),env)).status,401);
  assert.equal((await worker.fetch(request('/api/commerce/admin/me'),env)).status,401);
  assert.equal(await authorizeStaff(request('/staff','invalid'),env),null);
});

test('genuine-signature synthetic staff JWT enables protected staff UI and role only',async()=>{
  const fixture=await createFixture(), env=baseEnv();
  await withJWKS(fixture,async()=>{
    const token=await fixture.issue();
    const identity=await authorizeStaff(request('/staff',token),env);
    assert.deepEqual(identity,{email,staff:true,manufacturer:false,finance:false});
    const staff=await worker.fetch(request('/staff',token),env);
    assert.equal(staff.status,200);
    assert.match(staff.headers.get('cache-control'),/no-store/);
    assert.equal((await worker.fetch(request('/api/commerce/admin/me',token),env)).status,200);
  });
});

test('signature, wrong issuer, audience, email, lifetime and header failures all deny',async()=>{
  const fixture=await createFixture(), env=baseEnv();
  const now=Math.floor(Date.now()/1000);
  await withJWKS(fixture,async()=>{
    const cases=[
      await fixture.issue({iss:'https://intruder.cloudflareaccess.com'}),
      await fixture.issue({aud:'some-other-app'}),
      await fixture.issue({email:'not-staff@adido.invalid'}),
      await fixture.issue({exp:now-10}),
      await fixture.issue({nbf:now+3600}),
      await fixture.issue({}, {alg:'HS256'}),
      // Change a high-order signature sextet: changing only the final base64url
      // character can preserve decoded bytes because its padding bits are unused.
      await (async()=>{const [h,p,s]=(await fixture.issue()).split('.');
        return h+'.'+p+'.'+(s[0]==='A'?'B':'A')+s.slice(1)})()
    ];
    for(const token of cases)
      assert.equal((await worker.fetch(request('/staff',token),env)).status,401,'Expected denied token');
  });
});

test('missing issuer/team settings, audience or role allowlist fail closed',async()=>{
  const fixture=await createFixture();
  await withJWKS(fixture,async()=>{
    const token=await fixture.issue();
    for(const missing of ['ACCESS_TEAM_DOMAIN','ACCESS_AUD','STAFF_EMAILS']){
      const env=baseEnv();env[missing]='';
      assert.equal((await worker.fetch(request('/staff',token),env)).status,401,missing);
    }
    const env=baseEnv();env.ACCESS_TEAM_DOMAIN='https://not-cloudflare.invalid';
    assert.equal((await worker.fetch(request('/staff',token),env)).status,401);
  });
});

test('configured staff authentication does not activate public enquiries or money flows',async()=>{
  const fixture=await createFixture(),env=baseEnv();
  await withJWKS(fixture,async()=>{
    const token=await fixture.issue();
    assert.equal(intakeReady(env,origin+'/api/commerce/requests'),false);
    const config=await (await worker.fetch(request('/api/commerce/config'),env)).json();
    assert.equal(config.acceptingRequests,false);
    assert.equal(config.sitekey,null);
    const customer=new Request(origin+'/api/commerce/requests',{method:'POST',
      headers:{'content-type':'application/json',origin},body:JSON.stringify({name:'example'})});
    assert.equal((await worker.fetch(customer,env)).status,503);
    assert.equal((await worker.fetch(request('/api/commerce/track'),env)).status,404);
    assert.equal((await worker.fetch(request('/api/commerce/customer/quote'),env)).status,503);
    const payRequest=new Request(origin+'/api/commerce/admin/commissions/agreements',
      {method:'POST',headers:{'content-type':'application/json',origin,'Cf-Access-Jwt-Assertion':token},
       body:JSON.stringify({reference:'TEST'})});
    const paymentResponse=await worker.fetch(payRequest,env);
    assert.notEqual(paymentResponse.status,200);
    assert.notEqual(paymentResponse.status,201);
  });
});


test('Stage 11 private readiness requires a signed staff identity and core writes stay locked',async()=>{
  const fixture=await createFixture(),env=baseEnv();
  const path='/api/commerce/admin/readiness';
  assert.equal((await worker.fetch(request(path),env)).status,401);
  await withJWKS(fixture,async()=>{
    const token=await fixture.issue();
    const read=await worker.fetch(request(path,token),env);
    assert.equal(read.status,200);
    const status=await read.json();
    assert.equal(status.environment,'aquaform-private-staging');
    assert.equal(status.status,'locked');
    assert.equal(status.capabilities.staffWrites,false);
    assert.equal(status.capabilities.commissionWrites,false);
    assert.equal(status.capabilities.customerPayments,false);
    assert.ok(!JSON.stringify(status).includes(env.ACCESS_AUD));
    // The exact legacy route that used to allow changes despite the disabled
    // business gates must now refuse before touching a database row.
    const post=new Request(origin+'/api/commerce/admin/requests/AQ-123456789ABC/status',{
      method:'POST',headers:{origin,'content-type':'application/json',
      'Cf-Access-Jwt-Assertion':token},body:JSON.stringify({revision:0,status:'reviewing'})
    });
    const result=await worker.fetch(post,env);
    assert.equal(result.status,503);
    assert.match((await result.json()).error,/disabled/i);
  });
});
