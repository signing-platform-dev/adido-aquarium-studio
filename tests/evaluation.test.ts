import {describe,it,expect} from "vitest";
import {candidateOcclusionFraction,evaluateDetections,evaluateRelativeDepthOrdering,makeEvaluationTemplate} from "../src/ai/evaluation";
import type {DepthField} from "../src/ai/depthFusion";

describe("Stage 4B model-evaluation framework, tested only on labelled synthetic fixtures",()=>{
  it("computes matching correctly and does not invent sample precision on empty input",()=>{
    const truth=[{label:"couch",bbox:{x:.1,y:.2,width:.4,height:.3}}];
    const predictions=[{label:"couch",score:.9,bbox:[.1,.2,.4,.3] as [number,number,number,number]}];
    const result=evaluateDetections(predictions,truth);
    expect(result.precision).toBe(1);
    expect(result.recall).toBe(1);
    expect(result.matchedIoU).toBeCloseTo(1);
    const empty=evaluateDetections([],[]);
    expect(empty.precision).toBeNull();
    expect(empty.recall).toBeNull();
  });
  it("reports confusion counts and does not double-match the same object",()=>{
    const truth=[{label:"chair",bbox:{x:.1,y:.1,width:.2,height:.2}}];
    const pred=[
      {label:"chair",score:.9,bbox:[.1,.1,.2,.2] as [number,number,number,number]},
      {label:"chair",score:.6,bbox:[.1,.1,.2,.2] as [number,number,number,number]}
    ];
    const result=evaluateDetections(pred,truth);
    expect(result.truePositives).toBe(1);
    expect(result.falsePositives).toBe(1);
    expect(result.falseNegatives).toBe(0);
    expect(result.precision).toBe(.5);
  });
  it("checks relative near/far ordering only with labelled pairs and known model orientation",()=>{
    const values=Float32Array.from([.8,.1,.7,.2]);
    const field:DepthField={width:2,height:2,values,lowVariation:false};
    const metric=evaluateRelativeDepthOrdering(field,[{nearer:[0,0],farther:[1,0]}],true);
    expect(metric.pairwiseAccuracy).toBe(1);
    expect(evaluateRelativeDepthOrdering(field,[],true).pairwiseAccuracy).toBeNull();
  });
  it("estimates candidate occlusion without double-counting overlapping ground truth boxes",()=>{
    const rect={x:0,y:0,width:1,height:1};
    const coverage=candidateOcclusionFraction(rect,[{x:0,y:0,width:.5,height:1},{x:0,y:0,width:.5,height:1}]);
    expect(coverage).toBeCloseTo(.5,1);
    expect(coverage).toBeLessThanOrEqual(1);
  });
  it("publishes a truthful, data-hungry evaluation protocol",()=>{
    expect(makeEvaluationTemplate().warning).toContain("NOT a claim");
  });
});
