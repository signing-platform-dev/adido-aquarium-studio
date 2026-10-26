/**
 * Auditable evaluation of the AI-assisted room planner.
 *
 * All metrics require HUMAN-LABELLED photographs / comparisons. No fixture
 * in this repository establishes actual deployed-model accuracy.
 */
import { iou, overlap, type Detection, type RoomRect } from "./placement";
import type { DepthField } from "./depthFusion";
import { bilinearDepth } from "./depthFusion";

export interface GroundTruthObject {
  label:string;
  bbox:RoomRect;
}
export interface DetectionEvaluation {
  totalPredictions:number; groundTruthCount:number;
  truePositives:number;falsePositives:number;falseNegatives:number;
  precision:number|null;recall:number|null;f1:number|null;
  matchedIoU:number|null;
}
export function evaluateDetections(predictions:readonly Detection[],truth:readonly GroundTruthObject[],minIoU=.5):DetectionEvaluation{
  const used=new Set<number>();
  let tp=0,sumIoU=0;
  for(const prediction of [...predictions].sort((a,b)=>b.score-a.score)){
    const region:RoomRect={x:prediction.bbox[0],y:prediction.bbox[1],width:prediction.bbox[2],height:prediction.bbox[3]};
    let best=-1,bestOverlap=minIoU;
    for(let i=0;i<truth.length;i++){
      if(used.has(i)||truth[i].label!==prediction.label)continue;
      const score=iou(region,truth[i].bbox);
      if(score>=bestOverlap){best=i;bestOverlap=score}
    }
    if(best>=0){used.add(best);tp++;sumIoU+=bestOverlap}
  }
  const fp=predictions.length-tp,fn=truth.length-tp;
  const precision=predictions.length?tp/predictions.length:null;
  const recall=truth.length?tp/truth.length:null;
  const f1=precision===null||recall===null||precision+recall===0?
    null:2*precision*recall/(precision+recall);
  return{totalPredictions:predictions.length,groundTruthCount:truth.length,
    truePositives:tp,falsePositives:fp,falseNegatives:fn,
    precision,recall,f1,matchedIoU:tp?sumIoU/tp:null};
}
export interface DepthPair {
  /** Photo-normalised positions labelled by a human annotator. */
  nearer:[number,number];
  farther:[number,number];
}
export interface RelativeDepthEvaluation {
  labelledPairs:number;comparablePairs:number;agreements:number;
  pairwiseAccuracy:number|null;
}
export function evaluateRelativeDepthOrdering(field:DepthField,pairs:readonly DepthPair[],
  higherModelSignalIsNear:boolean):RelativeDepthEvaluation{
  let comparable=0,agrees=0;
  for(const item of pairs){
    const a=bilinearDepth(field,item.nearer[0],item.nearer[1]);
    const b=bilinearDepth(field,item.farther[0],item.farther[1]);
    if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)<.02)continue;
    comparable++;
    if((a>b)===higherModelSignalIsNear)agrees++;
  }
  return {labelledPairs:pairs.length,comparablePairs:comparable,
    agreements:agrees,pairwiseAccuracy:comparable?agrees/comparable:null};
}
export function candidateOcclusionFraction(candidate:RoomRect,obstructions:readonly RoomRect[]):number{
  // Union approx via fixed 20x20 sampling: unlike sum of overlapping boxes,
  // this score cannot exceed one even with repeated truth annotations.
  const nx=20,ny=20;
  let hits=0;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const px=candidate.x+candidate.width*(x+.5)/nx;
    const py=candidate.y+candidate.height*(y+.5)/ny;
    if(obstructions.some(b=>px>=b.x&&px<=b.x+b.width&&py>=b.y&&py<=b.y+b.height))hits++;
  }
  return hits/(nx*ny);
}
export function makeEvaluationTemplate(){
  return {
    instructions:"Annotate with consented / licensed images. No photos are uploaded to AQUAFORM by this benchmark format.",
    perImageFields:["image_id_opaque","annotated_furniture_boxes","model_detections","human_depth_pairs","candidate_occupied_regions","runtime_ms","hardware_class"],
    metrics:["furniture_precision_recall_at_IoU_0.5","relative_depth_pair_agreement","candidate_occlusion_fraction","inference_time_distribution"],
    warning:"Synthetic unit tests are NOT a claim of real-world performance."
  } as const;
}
