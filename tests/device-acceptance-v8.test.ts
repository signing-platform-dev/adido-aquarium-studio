import {describe,it,expect} from "vitest";
import {AcceptanceReview,ACCEPTANCE_STEPS} from "../src/scene/deviceAcceptance";
import {TouchGestureGate} from "../src/scene/touchGestureGate";

describe("Stage V8 real-device gesture guard",()=>{
  it("preserves one-pointer object manipulation",()=>{
    const gate=new TouchGestureGate();
    expect(gate.down(11,true)).toBe("drag");
    expect(gate.canDrag(11)).toBe(true);
    expect(gate.canDrag(12)).toBe(false);
    expect(gate.end(11)).toBe("commit-drag");
    expect(gate.fingers).toBe(0);
    expect(gate.draggingPointer).toBeNull();
  });
  it("aborts decoration drag immediately when second finger begins a pinch",()=>{
    const gate=new TouchGestureGate();
    expect(gate.down(21,true)).toBe("drag");
    expect(gate.down(22,false)).toBe("cancel-drag");
    expect(gate.canDrag(21)).toBe(false);
    expect(gate.canDrag(22)).toBe(false);
    expect(gate.fingers).toBe(2);
    expect(gate.end(21)).toBe("other");
    expect(gate.end(22)).toBe("other");
    expect(gate.down(23,true)).toBe("drag");
    expect(gate.end(23,true)).toBe("cancel-drag");
    gate.reset();expect(gate.fingers).toBe(0);
  });
  it("treats two touches started over empty space as camera navigation",()=>{
    const gate=new TouchGestureGate();
    expect(gate.down(1,false)).toBe("camera");
    expect(gate.down(2,true)).toBe("camera");
    expect(gate.canDrag(2)).toBe(false);
    expect(gate.end(2)).toBe("other");
    expect(gate.end(1)).toBe("other");
  });
});
describe("Stage V8 device acceptance report remains entirely local and anonymous",()=>{
  it("records only manual answers and aggregated performance figures",()=>{
    const report=new AcceptanceReview();
    const baseline=report.snapshot();
    expect(Object.keys(baseline.steps)).toHaveLength(ACCEPTANCE_STEPS.length);
    expect(Object.values(baseline.steps).every(v=>v==="untested")).toBe(true);
    report.set("pinch","issue");
    report.set("orbit","pass");
    report.saveFrameCheck({type:"complete",samples:6,quality:"balanced",
      medianFps:26,lowestFps:18,peakDrawCalls:105,peakTriangles:44000,
      message:"Injected secret or device ID must never be forwarded"});
    const output=report.toText();
    expect(output).toContain("[PASS] One-finger");
    expect(output).toContain("[ISSUE] Two-finger");
    expect(output).toContain("26 FPS median");
    expect(output).not.toContain("Injected secret");
    expect(output).not.toContain("userAgent");
    expect(output).not.toContain("IP address");
    report.reset();
    expect(report.snapshot().frameCheck).toBeNull();
    expect(report.snapshot().steps.pinch).toBe("untested");
  });
  it("rejects unsupported checklist keys and malformed readings",()=>{
    const review=new AcceptanceReview();
    expect(()=>review.set("unknown" as "orbit","pass")).toThrow();
    expect(()=>review.set("orbit","maybe" as "pass")).toThrow();
    expect(()=>review.saveFrameCheck({type:"complete",samples:6,quality:"balanced",
      medianFps:Number.NaN,lowestFps:0,peakDrawCalls:10,peakTriangles:10,message:""})).toThrow();
  });
});
