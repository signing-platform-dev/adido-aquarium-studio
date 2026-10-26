/**
 * Same-origin edge routing fragment for the existing AQUAFORM static/model Worker.
 * Wire before the static asset handler, alongside handleModelProxy().
 * Bind COMMERCE as a Cloudflare Worker service binding to aquaform-commerce-api.
 * This is NOT active until added to the hosting Worker's own fetch() dispatcher.
 */
export async function handleCommerceRoute(request,env){
  const pathname=new URL(request.url).pathname;
  const matched=pathname==="/staff" || pathname==="/api/commerce/config" ||
    pathname.startsWith("/api/commerce/");
  if(!matched)return null;
  if(!env.COMMERCE)return new Response(JSON.stringify({error:"Quotation service not configured"}),{
    status:503,headers:{"content-type":"application/json","cache-control":"no-store"}});
  return env.COMMERCE.fetch(request);
}
