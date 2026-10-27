import type {DeviceCheckResult} from "./deviceReview";

export const ACCEPTANCE_STEPS=Object.freeze([
  {id:"orbit",label:"One-finger orbit rotates the tank, not the page"},
  {id:"pinch",label:"Two-finger pinch zooms without moving aquarium decorations"},
  {id:"drag",label:"Dragging a selected decoration updates only that item"},
  {id:"orientation",label:"Portrait and landscape retain a usable camera and controls"},
  {id:"persistence",label:"A saved test design reloads with correct materials and layout"},
  {id:"quality",label:"Balanced and Immersive controls respond without crashes"},
  {id:"room",label:"Room planner opens without requiring a private photograph"}
] as const);
export type AcceptanceKey=(typeof ACCEPTANCE_STEPS)[number]["id"];
export type AcceptanceVerdict="untested"|"pass"|"issue";
export interface AcceptanceSnapshot{
  version:"V13";
  steps:Readonly<Record<AcceptanceKey,AcceptanceVerdict>>;
  frameCheck:DeviceCheckResult|null;
}
const allowed:readonly AcceptanceVerdict[]=["untested","pass","issue"];
export class AcceptanceReview{
  private readonly status=new Map<AcceptanceKey,AcceptanceVerdict>();
  private frameCheck:DeviceCheckResult|null=null;
  constructor(){for(const x of ACCEPTANCE_STEPS)this.status.set(x.id,"untested");}
  set(key:AcceptanceKey,status:AcceptanceVerdict):void{
    if(!this.status.has(key)||!allowed.includes(status))throw Error("Unsupported acceptance check");
    this.status.set(key,status);
  }
  saveFrameCheck(frame:DeviceCheckResult):void{
    if(frame.type!=="complete"||frame.samples<1||frame.samples>20
      ||!["balanced","high"].includes(frame.quality)
      ||![frame.medianFps,frame.lowestFps,frame.peakDrawCalls,frame.peakTriangles]
        .every(v=>Number.isFinite(v)&&v>=0))
      throw Error("Invalid local performance summary");
    // Never copy anything other than approved anonymous aggregated numbers.
    this.frameCheck={type:"complete",samples:frame.samples,quality:frame.quality,
      medianFps:frame.medianFps,lowestFps:frame.lowestFps,
      peakDrawCalls:frame.peakDrawCalls,peakTriangles:frame.peakTriangles,
      message:"Local indicative performance sample only; not certified."};
  }
  snapshot():AcceptanceSnapshot{
    return {version:"V13",
      steps:Object.fromEntries(ACCEPTANCE_STEPS.map(x=>[x.id,this.status.get(x.id)])) as Record<AcceptanceKey,AcceptanceVerdict>,
      frameCheck:this.frameCheck?{...this.frameCheck}:null};
  }
  reset():void{
    for(const x of ACCEPTANCE_STEPS)this.status.set(x.id,"untested");
    this.frameCheck=null;
  }
  toText():string{
    const snapshot=this.snapshot();
    const lines=[
      "AQUAFORM V13 — MANUAL PHYSICAL-DEVICE ACCEPTANCE",
      "Local, user-generated and optional; no identifying device data or photos.",
      "Not a manufacturer, security or performance certification.",
      "",
      ...ACCEPTANCE_STEPS.map(x=>`[${snapshot.steps[x.id].toUpperCase()}] ${x.label}`),
      "",
      snapshot.frameCheck?
        `Local render check: ${snapshot.frameCheck.medianFps} FPS median / ${snapshot.frameCheck.lowestFps} FPS lowest; ${snapshot.frameCheck.peakDrawCalls} draw calls peak; ${snapshot.frameCheck.peakTriangles} triangles peak; ${snapshot.frameCheck.samples} samples; ${snapshot.frameCheck.quality} quality.`:
        "Local render check: not captured.",
      "You may choose whether to copy/share this report. AQUAFORM does not transmit it."
    ];
    return lines.join("\n");
  }
}
