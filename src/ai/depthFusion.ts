import type { RoomRect } from "./placement";

/** Independent from model runtime; pure functions are unit-testable. */
export interface DepthField {
  width:number;
  height:number;
  values:Float32Array;
  lowVariation:boolean;
}
export interface DepthEvidence {
  /** Scene-relative median (higher/lower only within this image, not metres). */
  median:number;
  /** Interquartile range of depth signal under a candidate overlay. */
  spread:number;
  /** Image-depth edges: high values suggest foreground interruptions. */
  discontinuity:number;
  /** 0–1 visual consistency index. NOT confidence or fit probability. */
  consistency:number;
  validSamples:number;
}

function clamp(v:number,a=0,b=1):number{return Math.max(a,Math.min(b,v))}
export function validateDepthField(field:DepthField):boolean{
  return Number.isInteger(field.width)&&Number.isInteger(field.height)&&
    field.width>1&&field.height>1&&field.width*field.height===field.values.length&&
    field.values.length<=2_000_000;
}
export function bilinearDepth(field:DepthField,u:number,v:number):number{
  if(!validateDepthField(field))return NaN;
  const px=clamp(u)*(field.width-1),py=clamp(v)*(field.height-1);
  const x=Math.floor(px),y=Math.floor(py),xx=Math.min(field.width-1,x+1),yy=Math.min(field.height-1,y+1);
  const fx=px-x,fy=py-y,w=field.width;
  const a=field.values[y*w+x],b=field.values[y*w+xx],c=field.values[yy*w+x],d=field.values[yy*w+xx];
  if(![a,b,c,d].every(Number.isFinite))return NaN;
  return a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+d*fx*fy;
}
function quartile(values:number[],q:number):number{
  if(!values.length)return 0;
  const i=(values.length-1)*q,k=Math.floor(i);
  return values[k]*(1-(i-k))+(values[Math.min(values.length-1,k+1)])*(i-k);
}
/**
 * Measures depth coherence in the projected aquarium image rectangle.
 * This is not surface detection. Depth Anything predicts relative order;
 * there is no image-to-world calibration or semantic wall/floor segmentation.
 */
export function regionDepthEvidence(field:DepthField,rect:RoomRect):DepthEvidence|null{
  if(!validateDepthField(field)||field.lowVariation||
    rect.width<=0||rect.height<=0||rect.x<0||rect.y<0||
    rect.x+rect.width>1.00001||rect.y+rect.height>1.00001)return null;
  const nx=13,ny=9,values:number[]=[];
  let edgeSum=0,edges=0;
  const rows:number[][]=[];
  for(let j=0;j<ny;j++){
    const row:number[]=[];
    for(let i=0;i<nx;i++){
      const u=rect.x+rect.width*((i+.5)/nx),v=rect.y+rect.height*((j+.5)/ny);
      const value=bilinearDepth(field,u,v);
      row.push(value);
      if(Number.isFinite(value))values.push(value);
      if(i>0&&Number.isFinite(value)&&Number.isFinite(row[i-1])){edgeSum+=Math.abs(value-row[i-1]);edges++}
      if(j>0&&Number.isFinite(value)&&Number.isFinite(rows[j-1][i])){edgeSum+=Math.abs(value-rows[j-1][i]);edges++}
    }
    rows.push(row);
  }
  if(values.length<nx*ny*.85)return null;
  values.sort((a,b)=>a-b);
  const spread=quartile(values,.75)-quartile(values,.25);
  const gradient=edges?edgeSum/edges:0;
  // Depth variation and discontinuities indicate a visually cluttered
  // projection area, not whether it can structurally support a tank.
  const consistency=clamp(1 - spread*1.2 - gradient*2.5);
  return {
    median:quartile(values,.5),spread:Math.round(spread*1000)/1000,
    discontinuity:Math.round(gradient*1000)/1000,
    consistency:Math.round(consistency*1000)/1000,validSamples:values.length
  };
}
export function fusionAdjustment(evidence:DepthEvidence|null):number{
  if(!evidence)return 0;
  // Conservatively limited so a low-quality depth estimate cannot override
  // a strong furniture obstruction from real object detections.
  return Math.round(Math.max(-12,Math.min(12,(evidence.consistency-.65)*25))*10)/10;
}

export function heatmapRGBA(field:DepthField):Uint8ClampedArray{
  if(!validateDepthField(field))throw new Error("Invalid depth map");
  const pixels=new Uint8ClampedArray(field.width*field.height*4);
  for(let i=0;i<field.values.length;i++){
    const v=clamp(Number.isFinite(field.values[i])?field.values[i]:.5);
    const t=v*2;
    // Deep navy -> teal -> pale gold, legible on light and dark photos.
    let r:number,g:number,b:number;
    if(t<=1){r=24+t*30;g=46+t*118;b=89+t*68}
    else {const k=t-1;r=54+k*184;g=164+k*58;b=157-k*46}
    const n=i*4;
    pixels[n]=Math.round(r);pixels[n+1]=Math.round(g);
    pixels[n+2]=Math.round(b);pixels[n+3]=255;
  }
  return pixels;
}
