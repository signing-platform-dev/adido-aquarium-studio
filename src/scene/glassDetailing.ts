import * as THREE from "three";
import type {RenderQuality} from "./AquariumAtmosphere";
import type {WaterMood} from "../state/design";

/**
 * Studio-only optical joinery, NOT real laminated glass, silicone specifications
 * or proof of an aquarium's ability to hold water.
 * Its geometry is deliberately thin to avoid hiding fish, decor or touch targets.
 */
export interface GlassDetailBudget {
  quality:RenderQuality;
  seamRadius:number;
  visibleWaterlineOpacity:number;
  rimOpacity:number;
  meshLimit:number;
}
const PALETTE:Readonly<Record<WaterMood,number>>={
  natural:0xd2fff2,evening:0xb8d8fa,marine:0x9deaff
};
export function glassDetailBudget(quality:RenderQuality):GlassDetailBudget {
  return quality==="high"?
    {quality,seamRadius:.0065,visibleWaterlineOpacity:.34,rimOpacity:.20,meshLimit:12}:
    {quality,seamRadius:.0065,visibleWaterlineOpacity:.18,rimOpacity:0,meshLimit:6};
}

export function makeGlassDetailing(quality:RenderQuality,mood:WaterMood):THREE.Group{
  const budget=glassDetailBudget(quality);
  const group=new THREE.Group();
  group.name="AQUAFORM illustrated glass edge and waterline joinery";
  const silicone=new THREE.MeshStandardMaterial({
    color:0x2d5553,roughness:.53,metalness:0,
    transparent:true,opacity:.44,depthWrite:false
  });
  const meniscus=new THREE.MeshBasicMaterial({
    color:PALETTE[mood],transparent:true,opacity:budget.visibleWaterlineOpacity,
    depthWrite:false,toneMapped:false,side:THREE.DoubleSide
  });
  // Vertical clear-seal hints belong to glass corners, NOT to the aquascape.
  // Single six-sided cylinder geometry is shared and disposed once per group.
  const seamGeometry=new THREE.CylinderGeometry(
    budget.seamRadius,budget.seamRadius,2.38,6
  );
  for(const x of [-2.226,2.226])for(const z of [-.939,.939]){
    const joint=new THREE.Mesh(seamGeometry,silicone);
    joint.name="vertical-silicone-edge";
    joint.position.set(x,1.32,z);
    group.add(joint);
  }

  const lineGeometry=new THREE.BoxGeometry(4.38,.010,.014);
  for(const z of [-.928,.928]){
    const line=new THREE.Mesh(lineGeometry,meniscus);
    line.name="horizontal-waterline-meniscus";
    line.position.set(0,2.50,z);
    group.add(line);
  }

  if(quality==="high"){
    const sideGeometry=new THREE.BoxGeometry(.013,.010,1.84);
    for(const x of [-2.222,2.222]){
      const side=new THREE.Mesh(sideGeometry,meniscus);
      side.name="side-waterline-meniscus";
      side.position.set(x,2.50,0);
      group.add(side);
    }
    const reflected=new THREE.MeshBasicMaterial({
      color:PALETTE[mood],transparent:true,opacity:budget.rimOpacity,
      depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending
    });
    const bevelGeometry=new THREE.BoxGeometry(.011,2.34,.018);
    for(const x of [-2.216,2.216])for(const z of [-.945,.945]){
      const rim=new THREE.Mesh(bevelGeometry,reflected);
      rim.name="subtle-polished-edge-return";
      rim.position.set(x,1.32,z);
      group.add(rim);
    }
  }

  if(group.children.length>budget.meshLimit)
    throw new Error("Illustrative glass detail exceeded quality budget");
  return group;
}
