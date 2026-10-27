import * as THREE from "three";
import type { AssetId } from "../catalog";

/**
 * Stage 2 procedural assets. Enhanced silhouette, curvature, layering and
 * material variation, not yet species-accurate scans or licensed production GLBs.
 */

const material = (color: number, roughness = .87, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });

function beam(group: THREE.Group, a: THREE.Vector3, b: THREE.Vector3,
  radius: number, surface: THREE.Material, segments = 8): THREE.Mesh {
  const length = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * .59, radius, length.length(), segments),
    surface
  );
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), length.clone().normalize());
  mesh.position.copy(a).addScaledVector(length, .5);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function rock(smooth: boolean): THREE.Group {
  const group = new THREE.Group();
  // Deterministic vertex perturbation gives more geological character than
  // the Stage 1 primitive while remaining entirely local and reproducible.
  const geom = new THREE.IcosahedronGeometry(.59, smooth ? 2 : 1).toNonIndexed();
  const pos = geom.getAttribute("position");
  const colors: number[] = [];
  const base = new THREE.Color(smooth ? 0x9d9b8b : 0x72868c);
  const tone = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const dist = 1 + (smooth ? .035 : .16) * Math.sin(16 * x + 7 * y - 13 * z)
      + .04 * Math.cos(x * 29 + z * 21);
    const faceTone = .86 + (Math.sin((x + 1.4) * 22 + (y - z) * 17) + 1) * .13;
    for (let j = i; j < Math.min(pos.count, i + 3); j++) {
      pos.setXYZ(j, pos.getX(j) * dist, pos.getY(j) * dist, pos.getZ(j) * dist);
      tone.copy(base).multiplyScalar(faceTone);
      colors.push(tone.r, tone.g, tone.b);
    }
  }
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, flatShading: !smooth, metalness: .02
  }));
  mesh.scale.set(1.03, smooth ? .56 : .85, .82);
  mesh.position.y = .21;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

function driftwood(): THREE.Group {
  const group = new THREE.Group();
  const bark = material(0x70583d, .98);
  const secondary = material(0x9c7550, 1);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const trunk = [
    [v(-.53,0,-.14), v(-.21,.35,-.10),.16],
    [v(-.21,.35,-.10),v(.20,.86,-.03),.11],
    [v(.20,.86,-.03),v(.68,1.39,-.14),.075],
    [v(-.08,.62,-.07),v(-.59,1.13,.3),.074],
    [v(.43,1.12,-.1),v(.88,1.36,.26),.053],
    [v(-.27,.27,-.09),v(-.91,.45,-.28),.072],
    [v(.63,1.33,-.12),v(.86,1.71,-.38),.032],
    [v(-.50,.96,.21),v(-.71,1.29,.45),.035]
  ] as const;
  for (let i = 0; i < trunk.length; i++) {
    const [a,b,radius] = trunk[i];
    beam(group, a, b, radius, i%3 === 1 ? secondary : bark, 9);
  }
  return group;
}

function leafGeometry(long: boolean): THREE.BufferGeometry {
  const len = long ? .60 : .38;
  const width = long ? .075 : .135;
  const vertices: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  // Center vein and two bent sides provide a realistic leaf volume
  // without expensive subsurface scattering.
  const rows = 10;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const w = Math.sin(Math.PI * t) * width * (1 + .15 * t);
    const y = len * t;
    const curl = Math.sin(Math.PI * t) * (long ? .07 : .055);
    vertices.push(-w, y, -.015 - curl*.5);
    vertices.push(0, y, curl);
    vertices.push(w, y, -.015 - curl*.5);
    // Vein and margin tinting makes the otherwise flat illustrative leaves read
    // as organic without extra transparency, texture fetches or draw calls.
    const depth=.77+.20*t,edge=.90-.05*Math.sin(Math.PI*t);
    colors.push(depth*edge,depth*edge,depth*edge);
    colors.push(Math.min(1,depth*1.12),Math.min(1,depth*1.07),depth);
    colors.push(depth*edge,depth*edge,depth*edge);
    if (i < rows) {
      const a = i * 3, b = a + 3;
      indices.push(a,b,a+1, a+1,b,b+1, a+1,b+1,a+2, a+2,b+1,b+2);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function plant(kind: "anubias" | "fern" | "grass"): THREE.Group {
  const group = new THREE.Group();
  group.name = "AQUAFORM instanced aquatic foliage (illustrative)";
  const isGrass=kind==="grass",isFern=kind==="fern";
  const stemMat=material(isFern?0x3a825a:0x327450,.83);
  const leafMat=material(isFern?0x4f9665:isGrass?0x76ac74:0x31805a,.67);
  const darkMat=material(isFern?0x357a52:0x28694c,.76);
  leafMat.vertexColors=true;
  darkMat.vertexColors=true;
  const n=isGrass?24:isFern?14:10;
  // Four draw calls per plant at most: stems, two foliage tones, rather than
  // a separate draw for every individual stem and leaf on mobile WebGL.
  const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.59,1,1,5),stemMat,n);
  stems.name="instanced-stems";
  stems.castShadow=!isGrass;
  const leafGeom=leafGeometry(isFern||isGrass);
  const darkCount=Math.ceil(n/5);
  const foliage=new THREE.InstancedMesh(leafGeom,leafMat,n-darkCount);
  const darker=new THREE.InstancedMesh(leafGeom,darkMat,darkCount);
  foliage.name="instanced-leaves";
  darker.name="instanced-shadow-leaves";
  foliage.castShadow=darker.castShadow=!isGrass;
  const pivot=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0);
  const base=new THREE.Vector3(0,.01,0);
  let lightIndex=0,darkIndex=0;
  for(let i=0;i<n;i++){
    const angle=i*2.39996,varied=((i*31)%11)/11;
    const reach=isGrass?(.12+varied*.28):(.19+varied*.28);
    const height=isGrass?(.27+varied*.48):isFern?(.43+varied*.43):(.27+varied*.33);
    const tip=new THREE.Vector3(Math.cos(angle)*reach,height*.77,Math.sin(angle)*reach);
    const direction=tip.clone().sub(base);
    const length=direction.length();
    const radius=isGrass?.008:.013;
    pivot.position.copy(base).addScaledVector(direction,.5);
    pivot.quaternion.setFromUnitVectors(up,direction.normalize());
    pivot.scale.set(radius,length,radius);
    pivot.updateMatrix();
    stems.setMatrixAt(i,pivot.matrix);
    pivot.position.copy(tip);
    pivot.rotation.set(isGrass?.4+varied*.28:.22+varied*.25,angle,isGrass?.14:-.13);
    pivot.scale.setScalar(isGrass?.75+varied*.48:.85+varied*.5);
    pivot.updateMatrix();
    if(i%5===0)darker.setMatrixAt(darkIndex++,pivot.matrix);
    else foliage.setMatrixAt(lightIndex++,pivot.matrix);
  }
  for(const instance of [stems,foliage,darker]){
    instance.instanceMatrix.needsUpdate=true;
    instance.computeBoundingSphere();
    group.add(instance);
  }
  return group;
}

/** Organic lofted silhouette with varied dorsal-to-belly shading.
 * Artistic fish references; no species identification or livestock suitability claim.
 */
export function makeFishBodyGeometry():THREE.BufferGeometry{
  const rings=19,sides=16,positions:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let i=0;i<=rings;i++){
    const t=i/rings;
    const taper=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.73);
    const x=(t-.5)*.77;
    const vertical=.176*taper*(1.03-.25*t);
    const lateral=.143*taper*(.92+.15*Math.sin(Math.PI*t));
    for(let j=0;j<=sides;j++){
      const angle=j/sides*Math.PI*2;
      positions.push(x,Math.sin(angle)*vertical,lateral*Math.cos(angle));
      const belly=(Math.sin(angle)+1)/2;
      const tone=.68+.35*(1-belly)+.045*Math.sin(t*42+j*.4);
      colors.push(Math.min(1,tone),Math.min(1,tone*.99),Math.min(1,tone*.96));
      if(i<rings&&j<sides){
        const a=i*(sides+1)+j,b=a+sides+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function fish(blue: boolean): THREE.Group {
  const group = new THREE.Group();
  const color = blue ? 0x76b4c0 : 0xcfa76f;
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,vertexColors:true, metalness: .09, roughness: .33, clearcoat: .56, clearcoatRoughness: .19,
    iridescence:.16,iridescenceIOR:1.31
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: blue ? 0x5e98ab : 0xbb8d5d, side: THREE.DoubleSide,
    transparent: true, opacity: .84, roughness: .58, depthWrite: false
  });
  const body = new THREE.Mesh(makeFishBodyGeometry(),bodyMat);
  body.castShadow = true;
  group.add(body);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-.27,0);
  tailShape.quadraticCurveTo(-.48,.07,-.63,.18);
  tailShape.quadraticCurveTo(-.55,0,-.63,-.18);
  tailShape.quadraticCurveTo(-.45,-.07,-.27,0);
  const tail = new THREE.Mesh(new THREE.ShapeGeometry(tailShape,8),finMat);
  tail.position.z = .014;
  tail.name = "tail";
  group.add(tail);
  // Thin, gently curled silhouette fins read better than miniature spheres.
  // The translucent surfaces are aesthetic references, not species anatomy.
  const dorsalShape=new THREE.Shape();
  dorsalShape.moveTo(-.27,.105);
  dorsalShape.bezierCurveTo(-.18,.24,-.12,.34,-.01,.275);
  dorsalShape.bezierCurveTo(.055,.238,.16,.177,.22,.102);
  dorsalShape.quadraticCurveTo(-.04,.13,-.27,.105);
  const dorsal=new THREE.Mesh(new THREE.ShapeGeometry(dorsalShape,9),finMat);
  dorsal.name="dorsal-fin";
  dorsal.position.z=-.008;
  group.add(dorsal);
  const pelvicShape=new THREE.Shape();
  pelvicShape.moveTo(-.13,-.085);
  pelvicShape.quadraticCurveTo(-.02,-.245,.12,-.23);
  pelvicShape.quadraticCurveTo(.22,-.20,.21,-.095);
  pelvicShape.quadraticCurveTo(.04,-.116,-.13,-.085);
  const pelvic=new THREE.Mesh(new THREE.ShapeGeometry(pelvicShape,8),finMat);
  pelvic.name="pelvic-fin";
  pelvic.position.z=.008;
  group.add(pelvic);
  const eyeMat = material(0x14282c,.14);
  const glintMat = new THREE.MeshBasicMaterial({color:0xf7fbf4});
  for(const side of [-1,1]){
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),eyeMat);
    eye.position.set(.245,.045,side*.119);
    group.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.008,5,5),glintMat);
    glint.position.set(.252,.053,side*.137);
    group.add(glint);
  }
  // Gill arcs / fin rays share two draw calls for both sides and avoid textures
  // or expensive per-segment transparent mesh instances on entry-level phones.
  const gillPoints:number[]=[];
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const t0=i/7,t1=(i+1)/7;
      const makePoint=(t:number):[number,number,number]=>{
        const theta=-.90+t*1.82;
        return [.135+Math.sin(theta)*.025,Math.cos(theta)*.070-.015,
          side*(.123-Math.abs(theta)*.022)];
      };
      gillPoints.push(...makePoint(t0),...makePoint(t1));
    }
  }
  const gills=new THREE.BufferGeometry();
  gills.setAttribute("position",new THREE.Float32BufferAttribute(gillPoints,3));
  const arcs=new THREE.LineSegments(gills,new THREE.LineBasicMaterial({
    color:blue?0x5a8290:0x9b7751,transparent:true,opacity:.43,depthWrite:false
  }));
  arcs.name="subtle-gill-rays";
  group.add(arcs);
  // Subtle paired lateral lines and flexible pectoral fins give a less toy-like silhouette.
  const lineMaterial=new THREE.MeshStandardMaterial({
    color:blue?0xa1c8c7:0xd3b48e,transparent:true,opacity:.42,roughness:.72
  });
  for(const side of [-1,1]){
    const points=[
      new THREE.Vector3(-.22,-.011,side*.088),
      new THREE.Vector3(-.08,.003,side*.139),
      new THREE.Vector3(.10,.003,side*.139),
      new THREE.Vector3(.21,.006,side*.112)
    ];
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,.0025,4,false),lineMaterial);
    group.add(tube);
    const finShape=new THREE.Shape();
    finShape.moveTo(.04,-.025);finShape.quadraticCurveTo(-.10,-.20,-.29,-.19);
    finShape.quadraticCurveTo(-.13,-.12,.04,.03);
    const fin=new THREE.Mesh(new THREE.ShapeGeometry(finShape,8),finMat);
    fin.position.set(.06,-.045,side*.13);
    fin.rotation.y=side*.20;
    fin.rotation.z=side===1?-.08:.08;
    group.add(fin);
  }
  return group;
}

export function makeAssetMesh(id:AssetId):THREE.Group{
  switch(id){
    case "seiryu":return rock(false);
    case "riverstone":return rock(true);
    case "driftwood":return driftwood();
    case "anubias":return plant("anubias");
    case "fern":return plant("fern");
    case "grass":return plant("grass");
    case "goldfish":return fish(false);
    case "bluefish":return fish(true);
  }
}

/** Dispose only objects owned by the removed subtree. */
export function disposeTree(object:THREE.Object3D):void{
  const materials=new Set<THREE.Material>();
  const geometries=new Set<THREE.BufferGeometry>();
  object.traverse(child=>{
    if(!(child instanceof THREE.Mesh)&&!(child instanceof THREE.Points)&&!(child instanceof THREE.Line))return;
    geometries.add(child.geometry);
    const mats=Array.isArray(child.material)?child.material:[child.material];
    mats.forEach(m=>materials.add(m));
  });
  geometries.forEach(g=>g.dispose());
  const textures=new Set<THREE.Texture>();
  materials.forEach(m=>{
    const own=m as THREE.Material & {map?:THREE.Texture|null;bumpMap?:THREE.Texture|null;
      normalMap?:THREE.Texture|null;roughnessMap?:THREE.Texture|null};
    for(const tex of [own.map,own.bumpMap,own.normalMap,own.roughnessMap])
      if(tex)textures.add(tex);
    m.dispose();
  });
  textures.forEach(tex=>tex.dispose());
}
