import {describe,it,expect} from "vitest";
import {boundedSnapshotDimensions,flipSnapshotRows,SNAPSHOT_MAX_EDGE} from "../src/scene/snapshotCapture";

describe("Stage 19/V14 demand-only 3D snapshot capture",()=>{
  it("caps export framebuffer dimension while respecting aspect ratio",()=>{
    expect(boundedSnapshotDimensions(360,640)).toEqual({width:360,height:640});
    expect(boundedSnapshotDimensions(4000,2000)).toEqual({width:1600,height:800});
    expect(boundedSnapshotDimensions(1000,3000)).toEqual({width:533,height:1600});
    expect(boundedSnapshotDimensions(1,1000000)).toEqual({width:1,height:1600});
    expect(SNAPSHOT_MAX_EDGE).toBe(1600);
    for(const pair of [[0,1],[-1,7],[NaN,5],[500,Infinity],[3,0]]){
      expect(()=>boundedSnapshotDimensions(pair[0],pair[1])).toThrow();
    }
  });
  it("flips bottom-left GPU readback without changing the source",()=>{
    const raw=Uint8Array.from([
      1,2,3,255, 4,5,6,255, // bottom (WebGL)
      9,10,11,255, 12,13,14,255 // top
    ]);
    const before=raw.slice();
    const pixels=flipSnapshotRows(raw,2,2);
    expect([...pixels]).toEqual([
      9,10,11,255,12,13,14,255,
      1,2,3,255,4,5,6,255
    ]);
    expect(raw).toEqual(before);
  });
  it("does not allow malformed, oversized or ambiguous pixel buffers",()=>{
    expect(()=>flipSnapshotRows(new Uint8Array(3),2,2)).toThrow();
    expect(()=>flipSnapshotRows(new Uint8Array(0),0,2)).toThrow();
    expect(()=>flipSnapshotRows(new Uint8Array(20),1.25,4)).toThrow();
    expect(()=>flipSnapshotRows(new Uint8Array(6404),1601,1)).toThrow();
  });
});
