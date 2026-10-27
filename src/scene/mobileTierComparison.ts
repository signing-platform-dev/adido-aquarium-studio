import type {DeviceCheckResult} from "./deviceReview";
import type {RenderQuality} from "./AquariumAtmosphere";

/** Strictly private, in-memory comparison of voluntary device samples.
 * No user agent, IP, photograph, fingerprint, account, location, or tracking.
 * A changed aquarium design automatically invalidates the prior comparison.
 */
export interface TierEvidence {
  quality:RenderQuality;
  medianFps:number;
  lowestFps:number;
  peakDrawCalls:number;
  peakTriangles:number;
  minimumRenderScale:number;
  samples:number;
}
const tiers:readonly RenderQuality[]=["balanced","high"];
function canonical(r:DeviceCheckResult):TierEvidence{
  if(r.type!=="complete"||!tiers.includes(r.quality)||!Number.isInteger(r.samples)
      ||r.samples<2||r.samples>20)
    throw Error("Invalid mobile benchmark result");
  for(const x of [r.medianFps,r.lowestFps,r.peakDrawCalls,r.peakTriangles]){
    if(!Number.isFinite(x)||x<0||x>1e8)throw Error("Invalid performance numbers");
  }
  const scale=r.minimumRenderScale??1;
  if(!Number.isFinite(scale)||scale<=0||scale>1)throw Error("Invalid adaptive render scale");
  return {
    quality:r.quality,medianFps:r.medianFps,lowestFps:r.lowestFps,
    peakDrawCalls:r.peakDrawCalls,peakTriangles:r.peakTriangles,
    minimumRenderScale:scale,samples:r.samples
  };
}

export class MobileTierComparison{
  private readonly readings=new Map<RenderQuality,TierEvidence>();
  private designKey:string|null=null;
  /** designKey is held only in current JS memory and NEVER included in report. */
  add(result:DeviceCheckResult,designKey:string):void{
    const sample=canonical(result);
    if(!designKey||designKey.length>100000)throw Error("Missing or oversized comparison design");
    if(this.designKey!==null&&this.designKey!==designKey)this.readings.clear();
    this.designKey=designKey;
    this.readings.set(sample.quality,sample);
  }
  reset():void{this.readings.clear();this.designKey=null;}
  get complete():boolean{return this.readings.size===2;}
  snapshot():Readonly<{balanced:TierEvidence|null;high:TierEvidence|null}>{
    return {balanced:this.readings.get("balanced")?{...this.readings.get("balanced")!}:null,
      high:this.readings.get("high")?{...this.readings.get("high")!}:null};
  }
  status():string{
    const s=this.snapshot();
    if(!s.balanced&&!s.high)return "No device evidence yet. Run the check once in Balanced and once in Immersive using the same aquarium design.";
    if(!s.balanced||!s.high)
      return (s.balanced?"Balanced":"Immersive")+" sample saved locally. Switch to "+(s.balanced?"Immersive":"Balanced")+" and run the check again, keeping the same aquarium design.";
    const diff=s.balanced.medianFps-s.high.medianFps;
    const pct=(value:number)=>Math.round(value*100)+"%";
    const resolution=(s.balanced.minimumRenderScale<1||s.high.minimumRenderScale<1)?
      " Adaptive resolution changed during at least one check; compare the image sharpness too.":"";
    const speed=diff>0?`Balanced measured ${diff} more median FPS`:
      diff<0?`Immersive measured ${-diff} more median FPS`:"Both modes had the same median FPS";
    return `${speed} in this local sample (Balanced ${s.balanced.medianFps}, Immersive ${s.high.medianFps}). Minimum resolution: ${pct(s.balanced.minimumRenderScale)} vs ${pct(s.high.minimumRenderScale)}.${resolution} Repeat on a physical phone; this does not certify smoothness.`;
  }
  toText():string{
    const snapshot=this.snapshot();
    const row=(label:string,s:TierEvidence|null)=>s?
      `${label}: ${s.medianFps} median FPS; ${s.lowestFps} lowest; ${s.peakDrawCalls} peak draw calls; ${s.peakTriangles} peak triangles; ${Math.round(s.minimumRenderScale*100)}% minimum render resolution; ${s.samples} local windows.`:
      `${label}: not measured.`;
    return [
      "AQUAFORM — V13 MOBILE GRAPHICS COMPARISON (VOLUNTARY, LOCAL ONLY)",
      row("Balanced",snapshot.balanced),row("Immersive",snapshot.high),
      this.status(),
      "Not a controlled benchmark. Use the same phone, aquarium, lighting, navigation and visible tab for both readings.",
      "These are approximate in-browser frames, not GPU timing or a physical-device certification.",
      "No device IDs, browser identity, photograph, position, contact details or aquarium configuration are exported.",
      "AQUAFORM never submits this report automatically."
    ].join("\n");
  }
}
