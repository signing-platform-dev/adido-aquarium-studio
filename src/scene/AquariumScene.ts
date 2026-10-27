import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { assetById } from "../catalog";
import { clamp, type AquariumDesign, type Placement } from "../state/design";
import { disposeTree, makeAssetMesh } from "./meshFactory";
import { AquariumAtmosphere, type RenderQuality } from "./AquariumAtmosphere";
import { snapPosition } from "../configurator/logic";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makeFinishMaterial } from "./materialLibrary";
import { initialRenderQuality, renderProfile } from "./quality";
import { TouchGestureGate } from "./touchGestureGate";
import { makeOpticalStudio,studioFrame,type StudioView } from "./opticalStudio";
import { makeCabinetDoor, makeGlassAccents, studioContactShadowTexture, LocalFrameMeter, type FrameReading } from "./premiumDetails";
import { makeGlassDetailing } from "./glassDetailing";
import {makeRiverbedStones,setRiverbedQuality,sedimentPixel} from "./riverbedRealism";
import {AdaptivePixelBudget} from "./adaptivePixelBudget";
import {swimPose} from "./swimPose";
import {captureAquariumSnapshot} from "./snapshotCapture";
import {boundedCanvasPixelRatio} from "./canvasPixelBudget";
import {studioLightProfile} from "./studioLightingV24";
import {DragIntentGate} from "./dragIntentV25";
import {boundedCameraDistance} from "./cameraZoomPolicyV25";
import {frameIntervalV25,renderedFrameDeltaSeconds} from "./framePacingV25";
import {galleryStudioPalette} from "./galleryStudioV17";

export interface SceneHandlers {
  onSelect(id: string | null): void;
  onMove(id: string, x: number, z: number): void;
  /** Optional local-only performance display; never uploaded or stored. */
  onPerformance?(reading:FrameReading):void;
}

/** Browser-only, WebGL-based 3D editing scene. Owns all GPU objects and lifecycle. */
export class AquariumScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly orbit: OrbitControls;
  private readonly tank = new THREE.Group();
  private readonly stand = new THREE.Group();
  private readonly canopy = new THREE.Group();
  private furnitureKey = "";
  private lastFamily: string | null = null;
  private readonly grid = new THREE.Group();
  private gridVisible = false;
  private readonly objects = new THREE.Group();
  private readonly glassAccents = new THREE.Group();
  private glassDetailing = new THREE.Group();
  private optical = new THREE.Group();
  private opticsKey = "";
  private viewMode:StudioView="orbit";
  private cameraWasMoved=false;
  private readonly frameMeter = new LocalFrameMeter();
  private readonly pixelBudget = new AdaptivePixelBudget();
  private contactShadow:THREE.Mesh | null = null;
  private readonly atmosphere = new AquariumAtmosphere();
  private readonly ownedTextures: THREE.Texture[] = [];
  private pebbles: THREE.InstancedMesh | null = null;
  private reflectionTarget: THREE.WebGLRenderTarget | null = null;
  private readonly ambientLight = new THREE.HemisphereLight(0xc8f1e9,0x3e4540,1.3);
  private readonly galleryGroundMaterial=new THREE.MeshStandardMaterial({color:0x273d3b,roughness:.89});
  private readonly galleryWallMaterial=new THREE.MeshStandardMaterial({color:0x1c3637,roughness:.98});
  private readonly keyLight = new THREE.DirectionalLight(0xffe6d2,1.9);
  private readonly softFill = new THREE.DirectionalLight(0xd7ebf2,.76);
  private readonly glassMaterial = new THREE.MeshPhysicalMaterial({
    color:0xd9f1ef,roughness:.06,metalness:0,ior:1.46,
    transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,
    clearcoat:.35,clearcoatRoughness:.05,transmission:0,thickness:.08
  });
  private quality: RenderQuality = "balanced";
  private lastRender = 0;
  private visible = true;
  private visibilityObserver: IntersectionObserver | null = null;
  private readonly entities = new Map<string, THREE.Group>();
  private readonly waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x58a5bb, roughness: 0.12, metalness: 0.05,
    transparent: true, opacity: 0.075, depthWrite: false, side: THREE.DoubleSide
  });
  private readonly accentLight = new THREE.PointLight(0xb1e8d9, 8, 8);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.34);
  private readonly intersection = new THREE.Vector3();
  private readonly resize: ResizeObserver;
  private readonly handlers: SceneHandlers;
  private readonly isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private raf = 0;
  private elapsed = 0;
  private selectedId: string | null = null;
  private movingId: string | null = null;
  private readonly gesture=new TouchGestureGate();
  private readonly dragIntent=new DragIntentGate();
  private current: AquariumDesign;
  private destroyed = false;

  constructor(private readonly container: HTMLElement, design: AquariumDesign, handlers: SceneHandlers) {
    this.current = design;
    this.handlers = handlers;
    // Render buffers are not perpetually retained for the rare user-requested PNG.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    // Initial size is established by ResizeObserver below; avoid a transient
    // large GPU allocation before the responsive canvas dimensions are known.
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute("aria-label", "Interactive three-dimensional aquarium preview");
    this.renderer.domElement.style.touchAction = "none";

    this.camera.position.set(7.2, 4.5, 9.5);
    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.068;
    this.orbit.minDistance = 5.2;
    this.orbit.maxDistance = 24;
    this.orbit.maxPolarAngle = Math.PI * 0.57;
    this.orbit.target.set(0, .5, 0);
    this.orbit.addEventListener("start",()=>{this.cameraWasMoved=true;});

    this.buildEnvironment();
    this.buildTank();
    this.tank.add(this.atmosphere.root);
    const hints={hardwareConcurrency:navigator.hardwareConcurrency,
      deviceMemory:(navigator as Navigator & {deviceMemory?:number}).deviceMemory,
      coarsePointer:window.matchMedia("(pointer: coarse)").matches,
      reducedMotion:this.isReducedMotion};
    this.setQuality(initialRenderQuality(hints));
    this.setDesign(design);
    // Capture phase runs before OrbitControls' bubble listeners on the second
    // finger. Re-enable the camera first, otherwise its pinch handler misses it.
    this.renderer.domElement.addEventListener("pointerdown",this.onPinchPointerCapture,true);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.addEventListener("pointerup", this.onPointerEnd);
    this.renderer.domElement.addEventListener("pointercancel", this.onPointerEnd);
    window.addEventListener("blur",this.onInteractionInterrupt);
    document.addEventListener("visibilitychange",this.onVisibilityInterrupt);
    this.resize = new ResizeObserver(() => this.resizeCanvas());
    if ("IntersectionObserver" in window) {
      this.visibilityObserver = new IntersectionObserver(entries => {
        this.visible = entries.some(e => e.isIntersecting);
      }, { rootMargin: "180px" });
      this.visibilityObserver.observe(this.container);
    }
    this.resize.observe(container);
    this.resizeCanvas();
    this.raf = requestAnimationFrame(this.tick);
  }

  private buildEnvironment(): void {
    // Charcoal-gallery presentation enhances glass and cabinet contrast without
    // introducing unlicensed photos, HDRI downloads or extra GPU passes.
    this.scene.background = new THREE.Color(0x11292c);
    this.scene.fog = new THREE.FogExp2(0x11292c, 0.013);
    this.scene.add(this.ambientLight);
    this.keyLight.position.set(-5.5,8.5,7);
    this.keyLight.castShadow=true;
    this.keyLight.shadow.mapSize.set(1024,1024);
    this.keyLight.shadow.camera.left=-11;
    this.keyLight.shadow.camera.right=11;
    this.keyLight.shadow.camera.top=11;
    this.keyLight.shadow.camera.bottom=-11;
    this.keyLight.shadow.bias=-.00018;
    this.keyLight.shadow.normalBias=.03;
    this.scene.add(this.keyLight);
    this.softFill.position.set(5,5,-4);
    this.scene.add(this.softFill);
    this.accentLight.position.set(0, 2.7, 0.2);
    this.scene.add(this.accentLight);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 40), this.galleryGroundMaterial);
    ground.position.y = -2.06;
    ground.receiveShadow = true;
    this.scene.add(ground);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 0.4),this.galleryWallMaterial);
    wall.position.set(0, 7, -9);
    this.scene.add(wall);
    // Contact occlusion remains visible in Balanced/mobile mode with shadows off.
    // Gradient is first-party locally generated, not an external texture download.
    const occlusion=new THREE.Mesh(
      new THREE.PlaneGeometry(5.55,2.8),
      new THREE.MeshBasicMaterial({
        map:studioContactShadowTexture(),transparent:true,depthWrite:false,
        opacity:.73,toneMapped:false
      })
    );
    occlusion.rotation.x=-Math.PI/2;
    occlusion.position.set(0,-1.948,.10);
    occlusion.renderOrder=1;
    this.contactShadow=occlusion;
    this.scene.add(occlusion);
  }

  private buildTank(): void {
    this.scene.add(this.tank, this.stand);
    this.tank.add(this.objects, this.grid, this.canopy, this.glassAccents, this.optical, this.glassDetailing);
    this.replaceGlassAccents();
    const frame = new THREE.MeshStandardMaterial({ color: 0x16292b, roughness: 0.35, metalness: 0.48 });
    const sandTexture = this.makeSandTexture();
    const sand = new THREE.MeshStandardMaterial({
      color: 0xc7b08d, roughness: 1,
      map: sandTexture, bumpMap: sandTexture, bumpScale: 0.028
    });
    const glass = this.glassMaterial;
    const add = (target: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      target.add(mesh);
      return mesh;
    };
    add(this.tank, 4.44, 0.16, 1.86, 0, 0.20, 0, sand);
    this.addScatteredPebbles();
    add(this.tank, 4.45, 2.40, 1.86, 0, 1.34, 0, this.waterMaterial);
    for (const z of [-0.96, 0.96]) add(this.tank, 4.52, 2.52, 0.013, 0, 1.32, z, glass);
    for (const x of [-2.25, 2.25]) add(this.tank, 0.013, 2.52, 1.93, x, 1.32, 0, glass);
    for (const y of [0.08, 2.60]) {
      for (const z of [-0.97, 0.97]) add(this.tank, 4.55, 0.045, 0.05, 0, y, z, frame);
      for (const x of [-2.275, 2.275]) add(this.tank, 0.045, 0.045, 1.96, x, y, 0, frame);
    }
  }

  setDesign(design: AquariumDesign): void {
    this.current = design;
    this.tank.scale.set(design.widthCm / 100, design.heightCm / 50, design.depthCm / 45);
    this.stand.scale.set(design.widthCm / 100, 1, design.depthCm / 45);
    this.contactShadow?.scale.set(design.widthCm / 100, design.depthCm / 45, 1);
    this.updateOptics(design.mood);
    if(!this.cameraWasMoved)this.applyFraming();
    const mood = {
      natural: [0x1b3636, 0x58a5bb, 0x9ee5d5],
      evening: [0x101c29, 0x456f9b, 0x7eabcb],
      marine: [0x10304a, 0x2e92b8, 0x75d7e5]
    }[design.mood];
    // Architectural studio stays neutral; underwater mood affects the aquarium itself.
    this.scene.background = new THREE.Color(0x9ba7a1);
    if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.color.setHex(0x9ba7a1);
    this.waterMaterial.color.setHex(mood[1]);
    this.atmosphere.setMood(design.mood, design.light);
    this.applyStudioLighting();
    this.buildFurniture(design);
    if (this.gridVisible) this.drawGrid();
    const wanted = new Set(design.placements.map(p => p.id));
    for (const [id, obj] of this.entities) {
      if (!wanted.has(id)) { this.objects.remove(obj); disposeTree(obj); this.entities.delete(id); }
    }
    for (const p of design.placements) {
      let model = this.entities.get(p.id);
      if (!model) {
        model = makeAssetMesh(p.assetId);
        model.userData.placementId = p.id;
        this.objects.add(model);
        this.entities.set(p.id, model);
      }
      model.position.set(p.x * 1.8, assetById[p.assetId].category === "fish" ? 1.22 : 0.34, p.z * 0.69);
      model.rotation.y = p.rotationY;
      model.scale.setScalar(p.scale * assetById[p.assetId].suggestedScale);
    }
    this.markSelection(this.selectedId);
  }


  /** Parametric architecture, not a structural plan or manufacturer-certified product.
   * Built only when structure/material options change; object dragging does not regenerate meshes.
   */
  private buildFurniture(d: AquariumDesign): void {
    const key=[d.structure.family,d.structure.canopy,d.options.finish,d.options.standType,this.quality].join(":");
    if(key===this.furnitureKey)return;
    this.furnitureKey=key;
    for(const child of [...this.stand.children]) {
      this.stand.remove(child);disposeTree(child);
    }
    for(const child of [...this.canopy.children]) {
      this.canopy.remove(child);disposeTree(child);
    }
    const face=makeFinishMaterial(d.options.finish,this.quality,"front");
    const side=makeFinishMaterial(d.options.finish,this.quality,"body");
    const trim=new THREE.MeshStandardMaterial({color:0x263335,roughness:.31,metalness:.52});
    const detail=new THREE.MeshStandardMaterial({color:d.options.finish==="ivory"?0xa99d83:0x9c9e92,roughness:.48,metalness:.40});
    const slab=(parent:THREE.Group,w:number,h:number,depth:number,x:number,y:number,z:number,mat:THREE.Material)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,depth),mat);
      mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
      parent.add(mesh);return mesh;
    };
    // A common horizontal aquarium support; no implied strength/load capacity.
    slab(this.stand,4.58,.14,2.04,0,-.075,0,trim);
    const isFrame=d.options.standType==="metal"&&d.structure.family!=="integrated";
    if(isFrame){
      for(const x of [-2.12,2.12])for(const z of [-.87,.87])
        slab(this.stand,.105,1.82,.105,x,-1.05,z,trim);
      for(const z of [-.87,.87])
        slab(this.stand,4.35,.075,.095,0,-1.85,z,trim);
    }else{
      const family=d.structure.family;
      slab(this.stand,4.52,1.70,1.91,0,-.99,0,side);
      const sections=family==="compact"?2:family==="integrated"?4:3;
      for(let i=0;i<sections;i++){
        const unit=4.38/sections;
        const x=-2.19+unit*(i+.5);
        const panel=makeCabinetDoor(unit-.060,1.47,face,this.quality);
        panel.position.set(x,-.99,1.011);
        this.stand.add(panel);
        if(family==="compact"||family==="statement"){
          slab(this.stand,.036,.205,.048,x+(i%2?-.24:.24),-.97,1.063,detail);
        }
      }
      // Plinth and edge reveal: physical construction remains indicative.
      slab(this.stand,4.46,.11,1.89,0,-1.87,0,trim);
      slab(this.stand,4.43,.045,1.98,0,-.16,0,trim);
      if(family==="statement"){
        for(const x of [-2.14,2.14])
          slab(this.stand,.045,1.58,.06,x,-.99,1.022,detail);
      }
      if(family==="integrated"){
        // Behind the tank is a conceptual feature wall, with a floating TV panel
        // rather than an actual electrical or cabinetry installation plan.
        const wood=makeFinishMaterial(d.options.finish==="walnut"?"walnut":"oak",this.quality,"body");
        const shadow=new THREE.MeshStandardMaterial({color:0x121f23,roughness:.24,metalness:.16});
        slab(this.stand,5.10,7.0,.16,0,2.15,-1.42,wood);
        for(let i=0;i<17;i++)
          slab(this.stand,.023,7.0,.018,-2.42+i*.30,2.15,-1.323,detail);
        slab(this.stand,3.53,1.83,.13,0,3.86,-1.18,trim);
        slab(this.stand,3.38,1.68,.025,0,3.86,-1.093,shadow);
        // Thin lower media ledge visually continues beyond the tank frontage.
        slab(this.stand,5.08,.13,2.08,0,-.15,0,trim);
      }
    }
    const canopy=d.structure.canopy;
    if(canopy!=="open"){
      const capHeight=canopy==="hood"?.37:.13;
      slab(this.canopy,4.63,capHeight,2.06,0,2.71+capHeight/2,0,face);
      slab(this.canopy,4.66,.035,2.09,0,2.65,0,trim);
      if(canopy==="hood")
        slab(this.canopy,4.42,.09,1.90,0,3.11,0,trim);
    }
    if(this.lastFamily!==d.structure.family){
      this.lastFamily=d.structure.family;
      const integrated=d.structure.family==="integrated";
      // Retain the user's angle while resizing; a genuinely new furniture family
      // requests a fresh view that includes any tall integrated media wall.
      this.cameraWasMoved=false;
      this.viewMode="orbit";
      this.applyFraming();
    }
  }

  markSelection(id: string | null): void {
    this.selectedId = id;
    for (const [key, group] of this.entities) {
      group.traverse(child => {
        if (!(child instanceof THREE.Mesh)) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of materials) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.emissive.setHex(key === id ? 0x142d21 : 0x000000);
          }
        }
      });
    }
  }

  private readPointer(e: PointerEvent): void {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  /** Undo any in-progress drag if a second finger enters or a pointer is cancelled. */
  private cancelMovement(pointerId:number|null):void{
    if(this.movingId){
      const model=this.entities.get(this.movingId);
      const original=this.current.placements.find(p=>p.id===this.movingId);
      if(model&&original)model.position.set(original.x*1.8,model.position.y,original.z*.69);
    }
    this.movingId=null;
    this.dragIntent.cancel();
    this.orbit.enabled=true;
    if(pointerId!==null&&this.renderer.domElement.hasPointerCapture(pointerId))
      this.renderer.domElement.releasePointerCapture(pointerId);
  }

  private onInteractionInterrupt=():void=>{
    if(this.destroyed)return;
    if(this.movingId)this.cancelMovement(this.gesture.draggingPointer);
    this.gesture.reset();
    this.dragIntent.cancel();
    this.orbit.enabled=true;
  };
  private onVisibilityInterrupt=():void=>{
    if(document.hidden)this.onInteractionInterrupt();
  };

  private onPinchPointerCapture=(e:PointerEvent):void=>{
    const originalPointer=this.gesture.draggingPointer;
    if(originalPointer===null||originalPointer===e.pointerId||this.gesture.fingers!==1)return;
    if(this.gesture.down(e.pointerId,false)==="cancel-drag")
      this.cancelMovement(originalPointer);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if(e.pointerType==="mouse"&&e.button!==0)return;
    // A second finger is always camera navigation, never a second object drag.
    if(this.gesture.fingers>0){
      const first=this.gesture.draggingPointer;
      const outcome=this.gesture.down(e.pointerId,false);
      if(outcome==="cancel-drag")this.cancelMovement(first);
      return;
    }
    this.readPointer(e);
    const intersections=this.raycaster.intersectObjects([...this.entities.values()],true);
    let ancestor:THREE.Object3D|null=intersections[0]?.object??null;
    while(ancestor&&!ancestor.userData.placementId)ancestor=ancestor.parent;
    const id=ancestor?.userData.placementId as string|undefined;
    const decision=this.gesture.down(e.pointerId,Boolean(id));
    if(decision!=="drag"||!id){
      if(!id)this.handlers.onSelect(null);
      return;
    }
    this.handlers.onSelect(id);
    this.movingId=id;
    this.dragIntent.begin(e.pointerId,e.clientX,e.clientY,e.pointerType);
    this.orbit.enabled=false;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onPointerMove=(e:PointerEvent):void=>{
    if(!this.movingId||!this.gesture.canDrag(e.pointerId)||
       !this.dragIntent.canMove(e.pointerId,e.clientX,e.clientY))return;
    this.readPointer(e);
    if(!this.raycaster.ray.intersectPlane(this.floorPlane,this.intersection))return;
    const local=this.tank.worldToLocal(this.intersection.clone());
    const x=clamp(local.x/1.8,-1,1),z=clamp(local.z/.69,-1,1);
    const model=this.entities.get(this.movingId);
    if(model)model.position.set(x*1.8,model.position.y,z*.69);
  };

  private onPointerEnd=(e:PointerEvent):void=>{
    const decision=this.gesture.end(e.pointerId,e.type==="pointercancel");
    if(decision==="other")return;
    if(decision==="cancel-drag"){
      this.cancelMovement(e.pointerId);
      return;
    }
    const id=this.movingId;
    const didDrag=this.dragIntent.end(e.pointerId);
    this.movingId=null;
    this.orbit.enabled=true;
    if(this.renderer.domElement.hasPointerCapture(e.pointerId))
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    if(!id)return;
    const model=this.entities.get(id);
    const previous=this.current.placements.find(p=>p.id===id);
    if(!model||!previous)return;
    if(!didDrag){
      // A touch that never crossed the intent threshold is selection only.
      model.position.set(previous.x*1.8,model.position.y,previous.z*.69);
      return;
    }
    const x=clamp(model.position.x/1.8,-1,1),z=clamp(model.position.z/.69,-1,1);
    const snapped=snapPosition(x,z,this.current);
    if(Math.abs(previous.x-snapped.x)>.001||Math.abs(previous.z-snapped.z)>.001)
      this.handlers.onMove(id,snapped.x,snapped.z);
    else model.position.set(previous.x*1.8,model.position.y,previous.z*.69);
  };

  private effectiveCanvasDpr(cssWidth=this.container.clientWidth,
    cssHeight=this.container.clientHeight):number {
    return boundedCanvasPixelRatio(
      Math.max(1,cssWidth),Math.max(1,cssHeight),
      window.devicePixelRatio||1,this.quality,this.pixelBudget.scale);
  }

  private resizeCanvas(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width < 1 || height < 1) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    // Compute DPR before allocating size-dependent render buffers on resize.
    const dpr=this.effectiveCanvasDpr(width,height);
    if(Math.abs(this.renderer.getPixelRatio()-dpr)>.0001)
      this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    if(!this.cameraWasMoved)this.applyFraming();
  }



  setGridVisible(visible: boolean):void {
    this.gridVisible = visible;
    this.grid.visible = visible;
    if (visible) this.drawGrid();
  }

  private drawGrid(): void {
    for (const child of [...this.grid.children]) {
      this.grid.remove(child);
      if (child instanceof THREE.LineSegments) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }
    const d=this.current;
    const xStep=4.4*10/d.widthCm;
    const zStep=1.82*10/d.depthCm;
    const vertices:number[]=[];
    for (let x=0; x<=2.2+.0001; x+=xStep) {
      for (const sign of x===0?[1]:[-1,1]) {
        const a=sign*x;
        if(a< -2.17||a>2.17)continue;
        vertices.push(a,.306,-.89,a,.306,.89);
      }
    }
    for (let z=0; z<=.91+.0001; z+=zStep) {
      for(const sign of z===0?[1]:[-1,1]){
        const a=sign*z;
        if(a<-.89||a>.89)continue;
        vertices.push(-2.16,.306,a,2.16,.306,a);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    const material=new THREE.LineBasicMaterial({
      color:0xddf3e3,transparent:true,opacity:.28,depthWrite:false
    });
    const lines=new THREE.LineSegments(geometry,material);
    lines.renderOrder=9;
    this.grid.add(lines);
    this.grid.visible=this.gridVisible;
  }

  /** Pure, conservative art-direction values only; not a claim of physical lux/PAR. */
  private applyStudioLighting():void{
    const p=studioLightProfile(this.current.mood,this.current.light,this.quality);
    this.ambientLight.intensity=p.hemisphere;
    this.keyLight.intensity=p.key;
    this.keyLight.color.setHex(p.keyTint);
    this.softFill.intensity=p.fill;
    this.softFill.color.setHex(p.fillTint);
    this.accentLight.intensity=p.tankAccent;
    this.accentLight.color.setHex(p.tankTint);
    this.renderer.toneMappingExposure=p.exposure;
    const gallery=galleryStudioPalette(this.current.mood);
    (this.scene.background as THREE.Color).setHex(gallery.background);
    this.scene.fog?.color.setHex(gallery.fog);
    this.galleryGroundMaterial.color.setHex(gallery.floor);
    this.galleryWallMaterial.color.setHex(gallery.wall);
  }

  setQuality(quality: RenderQuality): void {
    this.quality=quality;
    this.pixelBudget.reset(quality);
    const profile=renderProfile(quality);
    this.applyStudioLighting();
    this.renderer.setPixelRatio(this.effectiveCanvasDpr());
    this.renderer.shadowMap.enabled=quality==="high";
    this.keyLight.castShadow=quality==="high";
    this.keyLight.shadow.mapSize.set(profile.shadowResolution,profile.shadowResolution);
    this.keyLight.shadow.map?.dispose();
    this.keyLight.shadow.map=null;
    this.glassMaterial.transmission=profile.transmission;
    this.glassMaterial.opacity=profile.glassOpacity;
    this.glassMaterial.roughness=profile.glassRoughness;
    this.glassMaterial.needsUpdate=true;
    if(profile.reflectionEnv){
      if(!this.reflectionTarget){
        try{
          const generator=new THREE.PMREMGenerator(this.renderer);
          const room=new RoomEnvironment();
          try { this.reflectionTarget=generator.fromScene(room,.04); }
          finally {room.dispose();generator.dispose();}
        }catch(error){ console.warn("Optional studio reflections unavailable",error); }
      }
      this.scene.environment=this.reflectionTarget?.texture??null;
      this.scene.environmentIntensity=.66;
    }else this.scene.environment=null;
    if(this.pebbles)setRiverbedQuality(this.pebbles,quality);
    this.atmosphere.setQuality(quality);
    this.replaceGlassAccents();
    if(this.current)this.updateOptics(this.current.mood);
    if(this.current && this.furnitureKey)this.buildFurniture(this.current);
    this.resizeCanvas();
  }

  /** Locally generated, mood-tinted aquatic depth. The tank remains a design concept. */
  private updateOptics(mood:AquariumDesign["mood"]):void{
    const key=mood+":"+this.quality;
    if(key===this.opticsKey)return;
    this.opticsKey=key;
    this.tank.remove(this.optical);
    disposeTree(this.optical);
    this.optical=makeOpticalStudio(this.quality,mood);
    this.tank.add(this.optical);
    // The glass detail belongs to the tank transform so width/depth/height
    // changes scale all seals together. Only mood or quality rebuilds it.
    this.tank.remove(this.glassDetailing);
    disposeTree(this.glassDetailing);
    this.glassDetailing=makeGlassDetailing(this.quality,mood);
    this.tank.add(this.glassDetailing);
  }

  private applyFraming():void{
    const aspect=this.camera.aspect>0?this.camera.aspect:1;
    const d=this.current;
    if(!d)return;
    const frame=studioFrame(aspect,d.structure.family,d.widthCm/100,d.heightCm/50,this.viewMode);
    this.orbit.target.set(...frame.target);
    this.camera.position.set(...frame.position);
    this.orbit.minDistance=Math.max(2.8,frame.distance*.46);
    this.orbit.maxDistance=Math.max(24,frame.distance*2.15);
    this.camera.updateProjectionMatrix();
    this.orbit.update();
  }

  /** Recreate only lightweight glints when the user explicitly changes quality. */
  private replaceGlassAccents():void{
    for(const obj of [...this.glassAccents.children]){
      this.glassAccents.remove(obj);
      disposeTree(obj);
    }
    const accents=makeGlassAccents(this.quality);
    // Keep generated nodes grouped under the existing tank transform.
    for(const child of [...accents.children])this.glassAccents.add(child);
  }

  private makeSandTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    const pixels = ctx.createImageData(192, 192);
    for(let y=0;y<192;y++)for(let x=0;x<192;x++){
      const i=(y*192+x)*4;
      const pixel=sedimentPixel(x,y);
      pixels.data.set(pixel,i);
    }
    ctx.putImageData(pixels, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 2);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.ownedTextures.push(texture);
    return texture;
  }

  private addScatteredPebbles(): void {
    // Single draw call; instanced tinting adds natural variation without extra assets.
    const stones=makeRiverbedStones();
    this.tank.add(stones);
    this.pebbles=stones;
    setRiverbedQuality(stones,this.quality);
  }

  setCamera(view: "front" | "top" | "orbit"): void {
    this.viewMode=view;
    this.cameraWasMoved=false;
    this.applyFraming();
  }

  /** Explicit touch and keyboard accessible zoom; preserves current orbit angle
   * and respects the same camera limits as pinch-to-zoom. No design mutation.
   */
  zoomBy(factor:number):boolean{
    if(!Number.isFinite(factor)||factor<=0||this.destroyed)return false;
    const offset=this.camera.position.clone().sub(this.orbit.target);
    const current=offset.length();
    if(!Number.isFinite(current)||current<=0)return false;
    const distance=boundedCameraDistance(current,factor,this.orbit.minDistance,this.orbit.maxDistance);
    if(Math.abs(distance-current)<.001)return false;
    this.camera.position.copy(this.orbit.target).addScaledVector(offset,distance/current);
    this.cameraWasMoved=true;
    this.orbit.update();
    return true;
  }

  snapshotPng(): string {
    return captureAquariumSnapshot(this.renderer,this.scene,this.camera);
  }

  private tick = (timestamp: number): void => {
    if (this.destroyed) return;
    const frameInterval=frameIntervalV25(this.quality,
      this.gesture.fingers>0,this.isReducedMotion);
    if (document.hidden || !this.visible || timestamp - this.lastRender < frameInterval) {
      if(document.hidden||!this.visible)this.frameMeter.sample(timestamp,false,this.quality,0,0);
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const delta=renderedFrameDeltaSeconds(timestamp,this.lastRender);
    this.lastRender = timestamp;
    if (!document.hidden) {
      if (!this.isReducedMotion){
        this.elapsed += delta;
        this.atmosphere.animate(delta);
      }
      for (const p of this.current.placements) {
        if (assetById[p.assetId].category !== "fish") continue;
        const group = this.entities.get(p.id);
        if (!group) continue;
        // While dragged, leave the object exactly under the finger.
        if(this.movingId===p.id)continue;
        const pose=swimPose(p,this.elapsed,this.isReducedMotion);
        group.position.set(pose.x,pose.y,pose.z);
        group.rotation.y=pose.rotationY;
        group.rotation.z=pose.roll;
        const tail=group.getObjectByName("tail");
        if(tail)tail.rotation.y=pose.tailYaw;
      }
      if (!this.isReducedMotion) {
        for (const p of this.current.placements) {
          if (assetById[p.assetId].category !== "plants") continue;
          const group = this.entities.get(p.id);
          if (!group) continue;
          // Instanced foliage trades per-leaf meshes for a handful of draw calls.
          // A restrained whole-cluster sway preserves life without rebuilding GPU buffers.
          group.rotation.z = Math.sin(this.elapsed * 1.1 + p.id.length*.71)*.009;
        }
      }
      this.orbit.update();
      this.renderer.render(this.scene, this.camera);
      const reading=this.frameMeter.sample(timestamp,true,this.quality,
        this.renderer.info.render.calls,this.renderer.info.render.triangles);
      if(reading){
        const lowered=this.pixelBudget.observe(reading.fps,timestamp,true);
        if(lowered)this.renderer.setPixelRatio(this.effectiveCanvasDpr());
        this.handlers.onPerformance?.({...reading,
          renderScale:this.pixelBudget.scale});
      }
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  dispose(): void {
    this.destroyed = true;
    this.gesture.reset();
    this.dragIntent.cancel();
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    this.visibilityObserver?.disconnect();
    this.renderer.domElement.removeEventListener("pointerdown",this.onPinchPointerCapture,true);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("pointerup", this.onPointerEnd);
    this.renderer.domElement.removeEventListener("pointercancel", this.onPointerEnd);
    window.removeEventListener("blur",this.onInteractionInterrupt);
    document.removeEventListener("visibilitychange",this.onVisibilityInterrupt);
    this.orbit.dispose();
    this.atmosphere.dispose();
    disposeTree(this.scene);
    this.reflectionTarget?.dispose();
    this.reflectionTarget=null;
    this.ownedTextures.forEach(texture => texture.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
