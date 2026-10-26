/**
 * Real pretrained monocular depth inference via Transformers.js.
 *
 * *Not* a metric measurement or a custom-trained AQUAFORM network.
 * The user opts into model download and inference; no photo pixels are sent
 * to the application server. Model files are downloaded from Hugging Face.
 */
export const DEPTH_MODEL_ID = "onnx-community/depth-anything-v2-small";
export type DepthBackend = "wasm" | "webgpu";
export interface RelativeDepthMap {
  width: number;
  height: number;
  /** Per-photo percentile-normalised model prediction; 0..1. Not metres. */
  values: Float32Array;
  backend: DepthBackend;
  runtimeMs: number;
  model: typeof DEPTH_MODEL_ID;
  /** P5/P95 model-value span. Not calibrated uncertainty. */
  dynamicRange: number;
  lowVariation: boolean;
}
interface DepthPipeline {
  (image: unknown): Promise<{
    predicted_depth: {
      dims: number[];
      data: Float32Array | number[] | Int32Array;
    };
  }>;
}
// Load the audited pinned browser build lazily from the official documented CDN.
// Keeping ONNX Runtime's 20MB+ WASM binary out of Cloudflare Worker scripts is
// essential for our free/low-cost deployment. No model files download until opt-in.
const TRANSFORMERS_CDN_URL="https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
type TransformersLibrary=typeof import("@huggingface/transformers");
let libraryPromise:Promise<TransformersLibrary>|null=null;
function loadTransformers():Promise<TransformersLibrary>{
  if(!libraryPromise) libraryPromise=import(/* @vite-ignore */ TRANSFORMERS_CDN_URL) as Promise<TransformersLibrary>;
  return libraryPromise.catch(error=>{libraryPromise=null;throw error});
}
const loaded=new Map<DepthBackend,DepthPipeline>();
const loading=new Map<DepthBackend,Promise<DepthPipeline>>();
function percentile(sorted:number[], fraction:number):number {
  if (!sorted.length) return 0;
  const at=Math.min(sorted.length-1,Math.max(0,(sorted.length-1)*fraction));
  const lo=Math.floor(at),hi=Math.ceil(at);
  return sorted[lo]+(sorted[hi]-sorted[lo])*(at-lo);
}
export function normalizePredictedDepth(data:ArrayLike<number>,width:number,height:number):{
  values:Float32Array;dynamicRange:number;lowVariation:boolean
}{
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||
     width*height>2_000_000||data.length!==width*height)
    throw new Error("Invalid depth tensor shape");
  const finite:number[]=[];
  for(let i=0;i<data.length;i++) if(Number.isFinite(data[i]))finite.push(data[i]);
  if(finite.length<data.length*.85)throw new Error("Depth inference returned too few valid pixels");
  // Strided percentiles are enough for robust scaling; avoid unbounded sorting.
  const sample:number[]=[];
  for(let i=0;i<data.length;i+=Math.max(1,Math.floor(data.length/18000)))
    if(Number.isFinite(data[i]))sample.push(data[i]);
  sample.sort((a,b)=>a-b);
  const p05=percentile(sample,.05),p95=percentile(sample,.95);
  const dynamicRange=Math.max(0,p95-p05);
  const lowVariation=dynamicRange<1e-5;
  const scale=lowVariation?1:1/dynamicRange;
  const values=new Float32Array(data.length);
  for(let i=0;i<data.length;i++)
    values[i]=Number.isFinite(data[i])?Math.max(0,Math.min(1,(data[i]-p05)*scale)):.5;
  return {values,dynamicRange,lowVariation};
}

async function createPipeline(backend:DepthBackend,onProgress?:(s:string)=>void):Promise<DepthPipeline>{
  const existing=loaded.get(backend);if(existing)return existing;
  const pending=loading.get(backend);if(pending)return pending;
  const promise=(async()=>{
    onProgress?.("Loading browser depth engine…");
    const lib=await loadTransformers();
    // Adido Group Cloudflare Worker streams public model files through a
    // same-origin, allowlisted proxy. No photograph ever traverses this route.
    // Local Vite development can use Hugging Face directly.
    if(import.meta.env.PROD && typeof window!=="undefined"){
      lib.env.remoteHost=window.location.origin+"/_hf/";
    }
    let lastPercent=-1;
    const progressCallback=(event:{status?:string;progress?:number;file?:string})=>{
      if(event.status==="progress"&&typeof event.progress==="number"){
        const pct=Math.round(event.progress);
        if(pct!==lastPercent&&pct%5===0){
          lastPercent=pct;
          onProgress?.("Downloading pretrained depth model · "+pct+"% of current file");
        }
      }else if(event.status==="initiate"){
        onProgress?.("Fetching model weights (significant one-time data download)…");
      }
    };
    const instance=await lib.pipeline("depth-estimation",DEPTH_MODEL_ID,{
      device:backend,
      dtype:"q8",
      progress_callback:progressCallback
    });
    return instance as unknown as DepthPipeline;
  })();
  loading.set(backend,promise);
  try {const result=await promise;loaded.set(backend,result);return result;}
  finally{loading.delete(backend)}
}
export async function estimateRelativeDepth(canvas:HTMLCanvasElement,opts:{
  preferWebGPU?:boolean;
  onProgress?:(message:string)=>void
}={}):Promise<RelativeDepthMap>{
  if(canvas.width<48||canvas.height<48)throw new Error("Photograph is too small for depth estimation");
  const start=performance.now();
  const lib=await loadTransformers();
  const downsized=document.createElement("canvas");
  const ratio=Math.min(1,512/Math.max(canvas.width,canvas.height));
  downsized.width=Math.max(48,Math.round(canvas.width*ratio));
  downsized.height=Math.max(48,Math.round(canvas.height*ratio));
  const ctx=downsized.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Cannot create local image buffer");
  ctx.drawImage(canvas,0,0,downsized.width,downsized.height);
  // Construct RawImage in memory. No image URL, server upload or remote inference.
  const image=lib.RawImage.fromCanvas(downsized);
  const hasGPU=typeof navigator!=="undefined"&&"gpu" in navigator;
  const preferred:DepthBackend=opts.preferWebGPU&&hasGPU?"webgpu":"wasm";
  let backend:DepthBackend=preferred;
  let result:Awaited<ReturnType<DepthPipeline>>;
  try{
    const estimator=await createPipeline(preferred,opts.onProgress);
    opts.onProgress?.("Estimating relative scene depth locally…");
    result=await estimator(image);
  }catch(error){
    if(preferred==="wasm")throw error;
    opts.onProgress?.("WebGPU unavailable; retrying with CPU/WASM. This may be slower and use more memory.");
    backend="wasm";
    const fallback=await createPipeline("wasm",opts.onProgress);
    result=await fallback(image);
  }
  const tensor=result?.predicted_depth;
  if(!tensor?.dims?.length||!tensor?.data)throw new Error("Depth model returned no usable tensor");
  const h=tensor.dims[tensor.dims.length-2];
  const w=tensor.dims[tensor.dims.length-1];
  const normalized=normalizePredictedDepth(tensor.data,w,h);
  return {...normalized,width:w,height:h,backend,
    runtimeMs:Math.round(performance.now()-start),model:DEPTH_MODEL_ID};
}
