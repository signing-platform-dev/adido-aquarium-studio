import type { Detection } from "./placement";
import { normalizeDetections } from "./placement";

export interface VisionResult {
  detections: Detection[];
  /** Neural model loaded and executed, not invented/fallback labels. */
  model: "@tensorflow-models/coco-ssd";
  backend: string;
  runtimeMs: number;
}
let detector: import("@tensorflow-models/coco-ssd").ObjectDetection | null = null;
let pending: Promise<import("@tensorflow-models/coco-ssd").ObjectDetection> | null = null;
let tf: typeof import("@tensorflow/tfjs-core") | null = null;
let activeBackend = "unknown";

async function initialize(): Promise<import("@tensorflow-models/coco-ssd").ObjectDetection> {
  if(detector)return detector;
  if(pending)return pending;
  pending=(async()=>{
    const [core,model]=await Promise.all([
      import("@tensorflow/tfjs-core"),import("@tensorflow-models/coco-ssd")
    ]);
    tf=core;
    try {
      await import("@tensorflow/tfjs-backend-webgl");
      if (!await core.setBackend("webgl")) throw new Error("WebGL ML backend unavailable");
      await core.ready();
    } catch {
      // CPU fallback for devices without a working TensorFlow WebGL backend.
      await import("@tensorflow/tfjs-backend-cpu");
      if(!await core.setBackend("cpu")) throw new Error("No supported ML backend");
      await core.ready();
    }
    activeBackend=core.getBackend();
    detector=await model.load({base:"lite_mobilenet_v2"});
    return detector;
  })();
  try {return await pending} catch (e) {pending=null;throw e}
}

/**
 * A pretrained convolutional object detector runs entirely on the locally
 * decoded HTMLCanvasElement. The browser *downloads model weights* from
 * TensorFlow's model host but does not upload room-photo pixels to the backend.
 */
export async function detectRoom(canvas:HTMLCanvasElement,progress?:(message:string)=>void):Promise<VisionResult> {
  if(canvas.width<32||canvas.height<32)throw new Error("Choose a larger room photograph");
  progress?.("Loading pretrained neural model · first use downloads weights");
  const start=performance.now();
  const model=await initialize();
  progress?.("Running neural-network object detection on your device");
  const raw=await model.detect(canvas,20,0.22);
  const detections=normalizeDetections(
    raw.map(p=>({class:p.class,score:p.score,bbox:p.bbox as [number,number,number,number]})),
    canvas.width,canvas.height
  );
  return {detections,backend:activeBackend,model:"@tensorflow-models/coco-ssd",runtimeMs:Math.round(performance.now()-start)};
}
export function detectorStatus():string {
  if(detector)return "Model loaded · "+activeBackend;
  return pending?"Loading model":"Model not loaded";
}
