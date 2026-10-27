import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProtectedStaging,classifyUnauthenticatedResponse,GUARDED_PATHS,STAGING_ORIGIN}
  from './staging-access-smoke.mjs';

const src=STAGING_ORIGIN+'/staff';
const response=(status,location)=>new Response(null,{status,headers:location?{location}:{}});

test('Cloudflare HTTPS Access redirects and explicit denials are acceptable',()=>{
  assert.deepEqual(classifyUnauthenticatedResponse(src,response(302,
    'https://crimson-mouse-651d.cloudflareaccess.com/cdn-cgi/access/login/app')),
    {status:302,guard:'access-login-redirect'});
  assert.equal(classifyUnauthenticatedResponse(src,response(302,
    '/cdn-cgi/access/login')).guard,'access-login-redirect');
  assert.equal(classifyUnauthenticatedResponse(src,response(403)).guard,'denied-http');
  assert.equal(classifyUnauthenticatedResponse(src,response(401)).guard,'denied-http');
});
test('anonymous 200, missing routes, outages and hostile redirects fail closed',()=>{
  for (const code of [200,201,404,429,500,503])
    assert.throws(()=>classifyUnauthenticatedResponse(src,response(code)),/did not receive/);
  for (const target of ['http://example.com/cdn-cgi/access/login',
    'https://evil.example/login','https://crimson-mouse-651d.cloudflareaccess.com/redirect',
    'https://other.workers.dev/cdn-cgi/access/login'])
    assert.throws(()=>classifyUnauthenticatedResponse(src,response(302,target)),
      /Unsafe|Unexpected/);
});
test('negative smoke only performs three cookie-free GET checks',async()=>{
  const urls=[],calls=[];
  const fake=async (url,init)=>{
    urls.push(url);calls.push(init);
    return response(302,'/cdn-cgi/access/login');
  };
  const checked=await checkProtectedStaging(fake);
  assert.deepEqual(checked.map(x=>x.path),GUARDED_PATHS);
  assert.deepEqual(urls,GUARDED_PATHS.map(p=>STAGING_ORIGIN+p));
  for(const call of calls){
    assert.equal(call.method,'GET');assert.equal(call.redirect,'manual');
    assert.equal(call.headers.accept,'text/html');
    assert.equal('body' in call,false);
    assert.equal('authorization' in call.headers,false);
  }
});
test('wrong target hostname cannot be checked accidentally',async()=>{
  await assert.rejects(()=>checkProtectedStaging(async()=>response(403),
    'https://other.example'),/unapproved hostname/);
});
