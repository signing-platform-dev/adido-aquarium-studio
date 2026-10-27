import {describe,it,expect} from "vitest";
import {DragIntentGate} from "../src/scene/dragIntentV25";
describe("Stage25 touch/mouse intentional placement",()=>{
  it("never moves an aquarium piece from an ordinary tap or hand jitter",()=>{
    const d=new DragIntentGate();
    d.begin(7,100,100,"touch");
    expect(d.canMove(7,105,105)).toBe(false);
    expect(d.end(7)).toBe(false);
    expect(d.canMove(7,200,200)).toBe(false);
  });
  it("moves only beyond the 10px touch threshold, then stays committed",()=>{
    const d=new DragIntentGate();
    d.begin(7,100,100,"touch");
    expect(d.canMove(7,106,107)).toBe(false);
    expect(d.canMove(7,106,108)).toBe(true);
    expect(d.canMove(7,101,101)).toBe(true);
    expect(d.end(7)).toBe(true);
  });
  it("supports accurate mouse/pen gestures without changing touch behavior",()=>{
    const d=new DragIntentGate();
    d.begin(1,3,3,"mouse");
    expect(d.canMove(1,5,5)).toBe(false);
    expect(d.canMove(1,7,3)).toBe(true);
    expect(d.end(1)).toBe(true);
    d.begin(2,3,3,"pen");
    expect(d.canMove(2,7,3)).toBe(false);
    expect(d.canMove(2,8,3)).toBe(true);
  });
  it("cancels safely when a second finger enters or browser cancels gesture",()=>{
    const d=new DragIntentGate();
    d.begin(1,100,100,"touch");
    expect(d.canMove(2,300,300)).toBe(false);
    d.cancel();
    expect(d.canMove(1,120,120)).toBe(false);
    expect(d.end(1)).toBe(false);
    d.begin(3,100,100,"touch");
    expect(d.end(4)).toBe(false);
    expect(d.canMove(3,110,100)).toBe(true);
  });
  it("rejects broken pointer inputs",()=>{
    const d=new DragIntentGate();
    expect(()=>d.begin(NaN,0,0,"mouse")).toThrow();
    expect(()=>d.begin(1,Infinity,0,"touch")).toThrow();
    d.begin(1,0,0,"touch");
    expect(d.canMove(1,NaN,20)).toBe(false);
    expect(d.end(1)).toBe(false);
  });
});
