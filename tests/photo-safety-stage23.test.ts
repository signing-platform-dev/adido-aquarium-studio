import {describe,it,expect} from "vitest";
import {boundedRoomPhotoDimensions,ROOM_PHOTO_LONG_EDGE,ROOM_PHOTO_MAX_DECODE_PIXELS} from "../src/ai/photoSafety";

describe("locally decoded room photo dimensions",()=>{
  it("keeps small photographs untouched",()=>{
    expect(boundedRoomPhotoDimensions(640,480)).toEqual({width:640,height:480});
  });
  it("conservatively scales portrait and landscape to the same bound",()=>{
    expect(boundedRoomPhotoDimensions(3000,2000)).toEqual({width:1180,height:787});
    expect(boundedRoomPhotoDimensions(2000,3000)).toEqual({width:787,height:1180});
    expect(boundedRoomPhotoDimensions(3000,3000)).toEqual({width:1180,height:1180});
  });
  it("rejects oversized decoded pictures even when compressed file is small",()=>{
    expect(()=>boundedRoomPhotoDimensions(10000,10000)).toThrow(/too large/);
    expect(boundedRoomPhotoDimensions(6000,4000)).toEqual({width:1180,height:787});
    expect(ROOM_PHOTO_MAX_DECODE_PIXELS).toBe(24_000_000);
  });
  it("fails closed on invalid photo metadata and invalid budgets",()=>{
    for(const [w,h] of [[0,400],[400,0],[NaN,9],[Infinity,100],[-3,5],[1.5,10]])
      expect(()=>boundedRoomPhotoDimensions(w,h)).toThrow(/Invalid/);
    expect(()=>boundedRoomPhotoDimensions(100,100,-1)).toThrow(/Invalid/);
    expect(()=>boundedRoomPhotoDimensions(100,100,1180,0)).toThrow(/Invalid/);
    expect(ROOM_PHOTO_LONG_EDGE).toBe(1180);
  });
});
