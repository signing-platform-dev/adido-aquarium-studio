import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {TouchGestureGate} from "../src/scene/touchGestureGate";
import {DragIntentGate} from "../src/scene/dragIntentV25";
import {renderedFrameDeltaSeconds} from "../src/scene/framePacingV25";

const sceneSource=()=>readFileSync(new URL("../src/scene/AquariumScene.ts",import.meta.url),"utf8");

describe("Stage 39: interrupted mobile interactions",()=>{
  it("resets an interrupted drag and safely restores future gestures",()=>{
    const pointers=new TouchGestureGate();
    const intent=new DragIntentGate();
    expect(pointers.down(21,true)).toBe("drag");
    intent.begin(21,10,10,"touch");
    expect(intent.canMove(21,35,35)).toBe(true);
    pointers.reset();
    intent.cancel();
    expect(pointers.draggingPointer).toBeNull();
    expect(pointers.fingers).toBe(0);
    expect(intent.canMove(21,60,60)).toBe(false);
    expect(pointers.down(22,true)).toBe("drag");
    expect(pointers.end(22,true)).toBe("cancel-drag");
  });
  it("registers and removes focus/visibility listeners, without committing unfinished moves",()=>{
    const src=sceneSource();
    expect(src).toContain('window.addEventListener("blur",this.onInteractionInterrupt)');
    expect(src).toContain('document.addEventListener("visibilitychange",this.onVisibilityInterrupt)');
    expect(src).toContain('window.removeEventListener("blur",this.onInteractionInterrupt)');
    expect(src).toContain('document.removeEventListener("visibilitychange",this.onVisibilityInterrupt)');
    expect(src).toContain('if(this.movingId)this.cancelMovement(this.gesture.draggingPointer)');
    expect(src).toContain("this.gesture.reset()");
    expect(src).toContain("this.dragIntent.cancel()");
    expect(src).toContain("this.orbit.enabled=true");
    expect(src).toContain("if(document.hidden)this.onInteractionInterrupt()");
  });
  it("does not accelerate animation after a background gap",()=>{
    expect(renderedFrameDeltaSeconds(2000,1000)).toBe(.05);
    expect(renderedFrameDeltaSeconds(1033,1000)).toBeCloseTo(.033);
    const src=sceneSource();
    expect(src).toContain("renderedFrameDeltaSeconds(timestamp,this.lastRender)");
    expect(src).not.toContain("this.lastFrame = timestamp");
  });
});
