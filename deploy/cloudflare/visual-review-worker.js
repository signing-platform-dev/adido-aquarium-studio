/**
 * AQUAFORM DESIGN REVIEW ONLY — never routes traffic to the commerce backend.
 *
 * Bind VISUAL_ASSETS to a dedicated KV namespace with text-only Vite build assets.
 * The private KV key `review/active-manifest` is updated only after verifying every
 * revision-scoped asset. No personal information, household photos, media or sales.
 *
 * The actual deployment must be a DIFFERENT Worker from the public Stage4B preview
 * and the non-public commerce Worker. See docs/VISUAL_PREVIEW_RELEASE.md.
 */
const MANIFEST_KEY="review/active-manifest";
const TYPES={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8"};
const DENY_PREFIX=["/api","/staff","/admin","/.","/server","/cgi-bin"];
const SAFE_HEADER={
  "X-Content-Type-Options":"nosniff",
  "X-Frame-Options":"DENY",
  "X-Robots-Tag":"noindex, nofollow, noarchive, noimageindex",
  "Referrer-Policy":"strict-origin-when-cross-origin",
  "Permissions-Policy":"camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Opener-Policy":"same-origin"
};
const CSP=[
  "default-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' blob: 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  // Only relevant after explicit local AI planner action; no external customer data upload.
  "connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net https://storage.googleapis.com https://raw.githubusercontent.com"
].join("; ");
function respond(body,status=200,extra={}){
  return new Response(body,{status,headers:{...SAFE_HEADER,"Cache-Control":"no-store",...extra}});
}
function resolve(path){
  if(path==="/"||path==="/index.html")return "index.html";
  if(path==="/collection/"||path==="/collection/index.html")return "collection/index.html";
  if(path==="/privacy/"||path==="/privacy/index.html")return "privacy/index.html";
  if(path.startsWith("/assets/")&&!path.includes(".."))return path.slice(1);
  if(path==="/build-source.json"||path==="/asset-manifest.json")return path.slice(1);
  return null;
}
export default {
  async fetch(request,env){
    const url=new URL(request.url),path=url.pathname;
    if(!["GET","HEAD"].includes(request.method))
      return respond("Preview is read-only",405,{"Allow":"GET, HEAD"});
    if(DENY_PREFIX.some(prefix=>path===prefix||path.startsWith(prefix+"/")))
      return respond("Not available in the visual preview",404);
    if(path==="/privacy"||path==="/collection"){
      const next=new URL(url);
      next.pathname=path+"/";
      // Redirects are still part of the private review surface. Preserve
      // noindex, no-store, anti-framing and permission restrictions here too.
      return respond(null,308,{"Location":next.toString()});
    }
    if(path==="/_review/health"){
      return respond(JSON.stringify({mode:"visual-only",backend:false,
        commerce:false,notifications:false,mediaPublication:false}),200,
        {"Content-Type":"application/json; charset=utf-8"});
    }
    const filename=resolve(path);
    if(!filename||!env.VISUAL_ASSETS)return respond("Not found",404);
    const manifestKey=env.VISUAL_MANIFEST_KEY??MANIFEST_KEY;
    if(typeof manifestKey!=="string"||
       !/^review\/(?:active-manifest|v[0-9]+-active-manifest)$/.test(manifestKey))
      return respond("Invalid review configuration",503);
    let manifest;
    try{manifest=await env.VISUAL_ASSETS.get(manifestKey,{type:"json"})}
    catch{return respond("Visual preview temporarily unavailable",503)}
    if(!manifest||!Array.isArray(manifest.paths)||!manifest.paths.includes(filename)||
       typeof manifest.revision!=="string"||
       !/^[0-9a-f]{40}$/.test(manifest.revision))
      return respond("Not found",404);
    // Immutable content-hashed chunks can be reused across verified builds.
    // Only an explicit, revision-scoped allowlist may reference an earlier key.
    // The release process MUST verify matching Git blob digests before aliasing.
    const alias=manifest.assetRevisions?.[filename];
    if(alias!==undefined&&(!filename.startsWith("assets/")||
      typeof alias!=="string"||!/^[0-9a-f]{40}$/.test(alias)))
      return respond("Invalid preview asset revision",503);
    const assetRevision=alias??manifest.revision;
    let body;
    try{body=await env.VISUAL_ASSETS.get("review/"+assetRevision+"/"+filename,"text")}
    catch{return respond("Visual preview temporarily unavailable",503)}
    if(body===null)return respond("Visual preview asset missing",503);
    const ext=filename.slice(filename.lastIndexOf("."));
    const headers={
      ...SAFE_HEADER,
      "Content-Type":TYPES[ext]||"text/plain; charset=utf-8",
      "Cache-Control":filename.startsWith("assets/")?
        "public, max-age=31536000, immutable":"no-store",
      "Content-Security-Policy":CSP,
      "X-AQUAFORM-Preview-Revision":manifest.revision,
      "X-AQUAFORM-Commerce":"disabled"
    };
    return new Response(request.method==="HEAD"?null:body,{status:200,headers});
  }
};
