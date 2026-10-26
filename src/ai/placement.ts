/**
 * Room-layout inference: object-aware 2D candidate scoring.
 *
 * Inputs are bounding boxes predicted by a pre-trained COCO-SSD detector,
 * expressed as fractions of the local photograph. This module never measures
 * real-world distance, floor strength, room depth, or electrical suitability.
 * No heuristic is called "neural" or "trained" — the detector is the learned part.
 */
import { regionDepthEvidence, fusionAdjustment, type DepthField, type DepthEvidence } from "./depthFusion";

export interface Detection {
  label: string;
  score: number;
  bbox: [number, number, number, number]; // x, y, width, height in [0,1]
}
export interface RoomRect { x:number; y:number; width:number; height:number }
export interface RoomCandidate {
  id: string; rect: RoomRect; score: number; explanation: string;
  avoided: string[]; caution: string[];
  depthEvidence?: DepthEvidence;
}
const objectsToAvoid = new Set([
  "person","cat","dog","chair","couch","bed","dining table","tv","laptop",
  "potted plant","refrigerator","sink","toilet","bench","vase","oven"
]);
const blockers = new Set(["person","cat","dog","couch","bed","chair","dining table","tv","refrigerator","sink"]);
const confidenceThreshold=0.27;
const clamp=(v:number,min=0,max=1)=>Math.min(max,Math.max(min,v));
export function normalizeDetections(
  list:readonly {class:string;score:number;bbox:[number,number,number,number]}[],
  width:number,height:number
):Detection[]{
  if(width<=0||height<=0)return [];
  return list.filter(x=>Number.isFinite(x.score)&&x.score>=confidenceThreshold && x.bbox.length===4)
    .map(x=>({
      label:x.class,score:clamp(x.score),
      bbox:[
        clamp(x.bbox[0]/width),clamp(x.bbox[1]/height),
        clamp(x.bbox[2]/width,0,1),clamp(x.bbox[3]/height,0,1)
      ] as Detection["bbox"]
    }))
    .filter(d=>d.bbox[2]>.008&&d.bbox[3]>.008&&d.bbox[0]+d.bbox[2]<=1.02&&d.bbox[1]+d.bbox[3]<=1.02)
    .sort((a,b)=>b.score-a.score)
    .slice(0,24);
}
export function overlap(a:RoomRect,b:RoomRect):number{
  const w=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x));
  const h=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  return w*h;
}
export function iou(a:RoomRect,b:RoomRect):number{
  const area=overlap(a,b);
  const union=a.width*a.height+b.width*b.height-area;
  return union>0?area/union:0;
}
function asRect(d:Detection):RoomRect{return{x:d.bbox[0],y:d.bbox[1],width:d.bbox[2],height:d.bbox[3]}}
export function candidateScore(rect:RoomRect,detections:readonly Detection[]):number{
  let score=100;
  // Avoid covering detected large furnishings/people, penalise overlapped visible area.
  for(const d of detections){
    if(!objectsToAvoid.has(d.label))continue;
    const area=overlap(rect,asRect(d));
    const fraction=area/Math.max(.0001,rect.width*rect.height);
    const penalty=(blockers.has(d.label)?195:85)*d.score*fraction;
    score-=penalty;
    if(rect.x<d.bbox[0]+d.bbox[2]&&rect.x+rect.width>d.bbox[0]&&rect.y<d.bbox[1]+d.bbox[3]&&rect.y+rect.height>d.bbox[1]){
      score-=Math.min(9,fraction*22*d.score);
    }
  }
  // Photographic composition only: gentle preference for image mid-range.
  const centre=rect.x+rect.width/2;
  score-=Math.abs(centre-.5)*17;
  if(rect.y<.20)score-=14;
  if(rect.y+rect.height>.92)score-=24;
  return Math.round(score*10)/10;
}
export function roomCandidates(detections:readonly Detection[],imageAspect:number,tankAspect:number,depth?:DepthField):RoomCandidate[]{
  // Photo-relative overlays, not metric or calibrated camera projection.
  const wide=Math.max(.28,Math.min(.49,.36+(.1*(tankAspect-1.9))));
  const h=Math.max(.17,Math.min(.35,wide/imageAspect*1.7));
  const w=wide;
  const positions:Array<[string,number,number]>= [
    ["Left wall composition",.24,.51],["Central focal piece",.5,.53],
    ["Right wall composition",.76,.51],["Low left vignette",.24,.69],
    ["Low central vignette",.5,.67],["Low right vignette",.76,.69],
    ["Raised left",.24,.35],["Raised right",.76,.35]
  ];
  const candidates=positions.map(([id,centerX,centerY])=>{
    const rect:RoomRect={x:clamp(Number(centerX)-w/2,0,1-w),y:clamp(Number(centerY)-h/2,0,1-h),width:w,height:h};
    const colliding=detections.filter(d=>objectsToAvoid.has(d.label)&&overlap(rect,asRect(d))>0.015).slice(0,5);
    const avoided=detections.filter(d=>objectsToAvoid.has(d.label)&&overlap(rect,asRect(d))<=0.015).slice(0,5).map(d=>d.label);
    const depthEvidence=depth?regionDepthEvidence(depth,rect):null;
    const score=candidateScore(rect,detections)+fusionAdjustment(depthEvidence);
    const caution=colliding.length?[
      "The concept would overlap a detected "+colliding.map(x=>x.label).join(", ")+". Reposition the preview before considering this spot."
    ]:["No major overlap with recognised furnishings in this photo."];
    if(depthEvidence)caution.push("Depth variation is compared only inside this single photograph; it cannot confirm a wall, floor, fit or distance.");
    caution.push("Appearance only: wall strength, floor load, access, sunlight and sockets have not been checked.");
    return {
      id:String(id),rect,score,
      avoided:Array.from(new Set(avoided)),
      ...(depthEvidence?{depthEvidence}:{}),
      explanation:colliding.length?
        "This composition overlaps "+colliding.map(d=>d.label+" ("+Math.round(d.score*100)+"%)").join(", ")+"."
        :detections.length?"Few detected obstructions in this photographic region.":"No supported furniture was recognised. This is only a generic photographic placement idea.",
      caution
    };
  });
  return candidates.sort((a,b)=>b.score-a.score).slice(0,3);
}
export function describeFindings(detections:readonly Detection[]):string[]{
  const classes=new Map<string,number>();
  for(const detection of detections.filter(d=>objectsToAvoid.has(d.label)))classes.set(detection.label,(classes.get(detection.label)||0)+1);
  const observations:string[]=[];
  if(classes.size)observations.push(
    "The trained detector recognised "+Array.from(classes.entries()).map(([name,n])=>n+" "+name+(n>1?"s":"")).join(", ")+"."
  );
  else observations.push("The model did not confidently identify supported furniture objects. This does not mean the room is empty.");
  if(classes.has("person")||classes.has("dog")||classes.has("cat"))
    observations.push("People or pets were detected; recommendations avoid covering their image regions.");
  if(classes.has("couch")||classes.has("bed"))
    observations.push("Large furniture regions affect the visual-placement ranking.");
  observations.push("This model does not identify power outlets, window glazing, load-bearing walls or usable floor area.");
  return observations;
}
