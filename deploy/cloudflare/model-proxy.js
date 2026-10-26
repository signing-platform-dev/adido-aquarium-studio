/**
 * Runtime fragment for the Adido Group Cloudflare Worker serving the compiled
 * Vite bundle. Only allowlisted public Depth Anything V2 files are proxied.
 *
 * This is a MODEL-ASSET proxy, not remote inference. Never accept image uploads.
 * Deploy to the same origin as the Stage 4B UI under '/_hf/'.
 */
export async function handleModelProxy(request){
  const url=new URL(request.url);
  const prefix="/_hf/onnx-community/depth-anything-v2-small/resolve/main/";
  if(!url.pathname.startsWith("/_hf/"))return null;
  if(!["GET","HEAD"].includes(request.method))
    return new Response("Method not allowed",{status:405,headers:{"allow":"GET, HEAD"}});
  if(!url.pathname.startsWith(prefix))return new Response("Model not allowed",{status:403});
  const file=url.pathname.slice(prefix.length);
  const allowed=file==="config.json"||file==="preprocessor_config.json"||
    /^onnx\/model(?:_[a-zA-Z0-9]+)?\.onnx$/.test(file);
  if(!allowed||file.includes(".."))return new Response("File not allowed",{status:403});
  // Redirects to Hugging Face public model hosting are followed server-side.
  // The response streams; model weights are not buffered in Worker memory.
  try{
    const upstream=await fetch(
      "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/"+file,
      {method:request.method,redirect:"follow",cf:{cacheTtl:86400,cacheEverything:true}}
    );
    const headers=new Headers();
    headers.set("content-type",upstream.headers.get("content-type")||(
      file.endsWith(".onnx")?"application/octet-stream":"application/json"));
    headers.set("cache-control","public, max-age=86400");
    headers.set("x-content-type-options","nosniff");
    headers.set("x-robots-tag","noindex,nofollow");
    const size=upstream.headers.get("content-length");
    if(size)headers.set("content-length",size);
    return new Response(request.method==="HEAD"?null:upstream.body,
      {status:upstream.status,headers});
  }catch(error){
    return new Response("Model host temporarily unavailable",{status:502,
      headers:{"content-type":"text/plain","cache-control":"no-store"}});
  }
}
