import type {RenderQuality} from "./AquariumAtmosphere";
import {renderProfile} from "./quality";

/** Private, in-browser resolution feedback. Does not transmit measurements,
 * modify saved design, or silently toggle the user's chosen quality mode.
 */
export class AdaptivePixelBudget {
  private step=0;
  private consecutiveSlow=0;
  private lastReductionMs=-Infinity;
  private tier:RenderQuality="balanced";

  /** Ratio to the current quality tier's normal render resolution. */
  get scale():number {return [1,.83,.69][this.step]}

  reset(quality:RenderQuality):void {
    this.tier=quality;this.step=0;this.consecutiveSlow=0;
    this.lastReductionMs=-Infinity;
  }

  /** Read actual local meter windows; ignore background and transient results.
   * Returns true only when the renderer must resize.
   * Never upgrades resolution automatically (prevents repeated oscillation).
   */
  observe(fps:number,timestampMs:number,visible=true):boolean{
    if(!visible||!Number.isFinite(fps)||!Number.isFinite(timestampMs)||fps<0){
      this.consecutiveSlow=0;return false;
    }
    const threshold=this.tier==="high"?24:18;
    if(fps>=threshold){
      this.consecutiveSlow=0;return false;
    }
    if(this.step===2)return false;
    this.consecutiveSlow++;
    if(this.consecutiveSlow<2||timestampMs-this.lastReductionMs<8000)return false;
    this.consecutiveSlow=0;
    this.step++;
    this.lastReductionMs=timestampMs;
    return true;
  }

  devicePixelRatio(deviceRatio:number):number{
    const safe=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
    const cap=renderProfile(this.tier).pixelRatioCap*this.scale;
    return Math.min(safe,Math.max(.67,cap));
  }
}
