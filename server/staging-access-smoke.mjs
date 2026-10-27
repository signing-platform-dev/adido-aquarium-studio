/**
 * AQUAFORM protected-staging negative smoke test.
 *
 * Anonymous checks ONLY. Does not attempt sign-in, use cookies, read a body,
 * submit requests, use secrets, or touch customer data.
 *
 * Purpose: verify the access-protected testing URL cannot anonymously expose
 * /staff, /api/commerce/config, /api/commerce/admin/readiness,\n * or /api/commerce/admin/me.
 */
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const STAGING_ORIGIN='https://aquaform-commerce-staging.adidogroup.workers.dev';
export const GUARDED_PATHS=Object.freeze([
  '/staff',
  '/api/commerce/config',
  '/api/commerce/admin/readiness',
  '/api/commerce/admin/me'
]);

export function classifyUnauthenticatedResponse(url, response) {
  const status=response.status,location=response.headers.get('location');
  if ([301,302,303,307,308].includes(status) && location) {
    let target;
    try { target=new URL(location,url); }
    catch { throw Error('Invalid login redirect target'); }
    if(target.protocol!=='https:')throw Error('Unsafe non-HTTPS redirect');
    const sameHost=target.origin===new URL(url).origin &&
      target.pathname.startsWith('/cdn-cgi/access/');
    const accessHost=target.hostname.endsWith('.cloudflareaccess.com') &&
      target.pathname.startsWith('/cdn-cgi/access/');
    if(sameHost||accessHost) return {status,guard:'access-login-redirect'};
    throw Error('Unexpected redirect (not proven to be Cloudflare Access)');
  }
  if (status===401||status===403) return {status,guard:'denied-http'};
  // A 200 from /api/commerce/config could accidentally leak configuration,
  // even when the response states that intake is disabled.
  throw Error('Unauthenticated staging request did not receive an Access challenge or denial: HTTP '+status);
}

export async function checkProtectedStaging(fetcher=fetch,origin=STAGING_ORIGIN) {
  if(origin!==STAGING_ORIGIN)throw Error('Refusing to probe an unapproved hostname');
  const result=[];
  for (const path of GUARDED_PATHS) {
    const url=origin+path;
    const response=await fetcher(url,{
      method:'GET',redirect:'manual',headers:{accept:'text/html'}
    });
    const verdict=classifyUnauthenticatedResponse(url,response);
    result.push({path,...verdict});
  }
  return result;
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try {
    const summary=await checkProtectedStaging();
    console.log(JSON.stringify({target:'AQUAFORM locked staging',anonymousAccess:'denied',checks:summary},null,2));
  }catch(error){
    console.error('PROTECTED STAGING SMOKE FAILED:',String(error.message||error));
    process.exitCode=1;
  }
}
