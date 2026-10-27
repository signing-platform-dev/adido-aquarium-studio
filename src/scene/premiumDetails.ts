import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { RenderQuality } from "./AquariumAtmosphere";

/** First-party, lightweight illustrative furniture dressing. Not real cabinetry shop drawings. */
export function makeCabinetDoor(width:number,height:number,front:THREE.Material,quality:RenderQuality):THREE.Group{
  const group=new THREE.Group();
  group.name="AQUAFORM bevelled door concept";
  const corner=Math.min(.043,width*.06,height*.035);
  const geom=new RoundedBoxGeometry(width,height,.082,quality==="high"?3:2,corner);
  const face=new THREE.Mesh(geom,front);
  face.castShadow=quality==="high";
  face.receiveShadow=true;
  group.add(face);
  // A narrow recessed dark gasket separates the soft-radius furniture front
  // from its supporting carcass without fake broad decorative stripes.
  const gasket=new THREE.Mesh(new RoundedBoxGeometry(width+.015,height+.015,.035,2,corner+.005),
    new THREE.MeshStandardMaterial({color:0x111c1d,roughness:.89}));
  gasket.position.z=-.067;
  group.add(gasket);
  if(quality==="high"){
    // Delicate satin-metal inset on one edge; not an actual door hardware schedule.
    const strip=new THREE.Mesh(new THREE.BoxGeometry(.008,height*.66,.008),
      new THREE.MeshStandardMaterial({color:0xb0a591,metalness:.71,roughness:.28}));
    strip.position.set(width*.42,0,.049);
    group.add(strip);
  }
  return group;
}

/** Expensive GPU transparency is not needed for subtle glass panel glints. */
export function makeGlassAccents(quality:RenderQuality):THREE.Group{
  const group=new THREE.Group();
  group.name="AQUAFORM glass light returns";
  const glass=new THREE.MeshBasicMaterial({
    color:0xecfff9,transparent:true,opacity:quality==="high"?.095:.052,
    depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
  });
  const spans=quality==="high"?
    [[-2.06,.065,0],[1.81,.032,0],[-1.62,.012,0]]:
    [[-2.06,.043,0],[1.81,.025,0]];
  for(const [x,w] of spans){
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,2.25),glass);
    plane.position.set(x,1.37,.995);
    plane.rotation.z=-.037;
    plane.renderOrder=7;
    group.add(plane);
  }
  return group;
}

export function studioContactShadowTexture(size=128):THREE.CanvasTexture{
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("2D canvas not available");
  const gradient=ctx.createRadialGradient(size/2,size/2,size*.07,size/2,size/2,size*.49);
  gradient.addColorStop(0,"rgba(28,36,34,.54)");
  gradient.addColorStop(.62,"rgba(28,36,34,.21)");
  gradient.addColorStop(1,"rgba(28,36,34,0)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,size,size);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

/** Tiny local frame meter; no network request, analytics cookie, or external telemetry. */
export interface FrameReading{
  fps:number;
  drawCalls:number;
  triangles:number;
  quality:RenderQuality;
  /** Current local resolution ratio, not a remote device measurement. */
  renderScale?:number;
}
export class LocalFrameMeter{
  private started=0;
  private frames=0;
  constructor(private readonly intervalMs=2250){}
  sample(timestamp:number,visible:boolean,quality:RenderQuality,calls:number,triangles:number):FrameReading|null{
    if(!visible||this.started===0||timestamp-this.started>6500){
      this.started=visible?timestamp:0;this.frames=0;
      return null;
    }
    this.frames++;
    const elapsed=timestamp-this.started;
    if(elapsed<this.intervalMs)return null;
    const report={
      fps:Math.max(0,Math.round(this.frames*1000/elapsed)),
      drawCalls:Math.max(0,Math.trunc(calls)),
      triangles:Math.max(0,Math.trunc(triangles)),
      quality
    };
    this.started=timestamp;this.frames=0;
    return report;
  }
}
