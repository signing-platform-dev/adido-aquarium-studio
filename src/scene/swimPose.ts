import type {Placement} from "../state/design";

export interface SwimPose{
  x:number;y:number;z:number;
  rotationY:number;roll:number;tailYaw:number;
}

/** Deterministic, concept-only fish movement. Illustrative, not species
 * behaviour or evidence of aquatic welfare / biological suitability.
 */
export function swimPose(p:Pick<Placement,"id"|"x"|"z"|"rotationY">,
  elapsedSeconds:number,paused=false):SwimPose {
  const baseX=Math.max(-1.8,Math.min(1.8,p.x*1.8));
  const baseZ=Math.max(-.69,Math.min(.69,p.z*.69));
  if(paused||!Number.isFinite(elapsedSeconds))
    return{x:baseX,y:1.12,z:baseZ,rotationY:p.rotationY,roll:0,tailYaw:0};
  // FNV-1a creates a stable phase per fish; equal-length placement ids do
  // not force identical fish to swim in synchrony.
  let hash=2166136261;
  for(let i=0;i<p.id.length;i++){
    hash=Math.imul(hash^p.id.charCodeAt(i),16777619);
  }
  const phase=(hash>>>0)/4294967296*Math.PI*2;
  const pace=.30+((hash>>>7)%12)/100;
  const t=Math.max(0,elapsedSeconds);
  const sway=Math.sin(t*pace+phase);
  const depth=Math.sin(t*pace*.69+phase*1.19);
  const wiggle=Math.sin(t*(3.8+(hash%13)/12)+phase);
  return {
    x:Math.max(-1.8,Math.min(1.8,baseX+sway*.085)),
    y:1.12+Math.sin(t*.47+phase)*.045,
    z:Math.max(-.69,Math.min(.69,baseZ+depth*.045)),
    rotationY:p.rotationY+Math.cos(t*pace+phase)*.12,
    roll:Math.sin(t*.57+phase)*.025,
    tailYaw:wiggle*.26
  };
}
