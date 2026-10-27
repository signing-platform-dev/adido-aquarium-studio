import type { FrameReading } from "./premiumDetails";
import type { RenderQuality } from "./AquariumAtmosphere";

export interface DeviceCheckResult {
  type:"complete";
  samples:number;
  quality:RenderQuality;
  medianFps:number;
  lowestFps:number;
  peakDrawCalls:number;
  peakTriangles:number;
  /** Lowest local adaptive resolution observed; unit interval [0,1]. */
  minimumRenderScale?:number;
  /** Qualitative only: no guaranteed threshold, certification or personal tracking. */
  message:string;
}
export type DeviceCheckUpdate=
  |{type:"progress";sample:number;total:number}
  |{type:"cancelled";message:string}
  |DeviceCheckResult;
const median=(values:number[])=>{
  const sorted=[...values].sort((a,b)=>a-b),m=Math.floor(sorted.length/2);
  return sorted.length%2?sorted[m]:(sorted[m-1]+sorted[m])/2;
};
/** User-invoked and entirely memory-local. Never stores UA, identifiers or logs. */
export class DeviceReviewSession{
  private records:FrameReading[]=[];
  private startedAt=0;
  private quality:RenderQuality="balanced";
  constructor(private readonly count=6){
    if(!Number.isInteger(count)||count<2||count>20)throw Error("Invalid device check sample count");
  }
  start(quality:RenderQuality,now=Date.now()):void{
    if(!["balanced","high"].includes(quality)||!Number.isFinite(now)||now<=0)
      throw Error("Invalid local device check start");
    this.records=[];this.startedAt=now;this.quality=quality;
  }
  cancel():void{this.records=[];this.startedAt=0}
  get active(){return this.startedAt!==0}
  push(reading:FrameReading,now=Date.now()):DeviceCheckUpdate|null{
    if(!this.active)return null;
    // A broken graphics reading must never become a misleading performance
    // report. Do not retain invalid values or any device-identifying text.
    const finiteCounter=(v:number)=>Number.isFinite(v)&&v>=0&&v<=100_000_000;
    const valid=Number.isFinite(now)&&now>=this.startedAt&&now-this.startedAt<=36000
      &&reading.quality===this.quality
      &&finiteCounter(reading.fps)
      &&Number.isInteger(reading.drawCalls)&&finiteCounter(reading.drawCalls)
      &&Number.isInteger(reading.triangles)&&finiteCounter(reading.triangles)
      &&(reading.renderScale===undefined||
        (Number.isFinite(reading.renderScale)&&reading.renderScale>0&&reading.renderScale<=1));
    if(!valid){
      this.cancel();
      return {type:"cancelled",message:"Invalid or interrupted local frame sample. Retry with the editor visible and quality unchanged."};
    }
    this.records.push({...reading});
    if(this.records.length<this.count)return {type:"progress",sample:this.records.length,total:this.count};
    const fps=this.records.map(x=>x.fps);
    const report:DeviceCheckResult={type:"complete",samples:this.records.length,quality:this.quality,
      medianFps:median(fps),lowestFps:Math.min(...fps),
      peakDrawCalls:Math.max(...this.records.map(x=>x.drawCalls)),
      peakTriangles:Math.max(...this.records.map(x=>x.triangles)),
      minimumRenderScale:Math.min(...this.records.map(x=>
        typeof x.renderScale==="number"&&Number.isFinite(x.renderScale)
          &&x.renderScale>0&&x.renderScale<=1?x.renderScale:1)),
      message:"Local indicative reading only. Repeat on physical phones while orbiting, resizing and pinch-zooming; software browser FPS is not hardware evidence."};
    this.cancel();
    return report;
  }
}
