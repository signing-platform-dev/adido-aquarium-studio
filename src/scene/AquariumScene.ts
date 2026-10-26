import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { assetById } from "../catalog";
import { clamp, type AquariumDesign, type Placement } from "../state/design";
import { disposeTree, makeAssetMesh } from "./meshFactory";
import { AquariumAtmosphere, type RenderQuality } from "./AquariumAtmosphere";
import { snapPosition } from "../configurator/logic";

export interface SceneHandlers {
  onSelect(id: string | null): void;
  onMove(id: string, x: number, z: number): void;
}

/** Browser-only, WebGL-based 3D editing scene. Owns all GPU objects and lifecycle. */
export class AquariumScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly orbit: OrbitControls;
  private readonly tank = new THREE.Group();
  private readonly stand = new THREE.Group();
  private readonly cabinet = new THREE.Group();
  private readonly legMeshes: THREE.Mesh[] = [];
  private readonly grid = new THREE.Group();
  private gridVisible = false;
  private readonly cabinetMaterial = new THREE.MeshStandardMaterial({color: 0x1b2c2c,roughness:.69,metalness:.05});
  private readonly objects = new THREE.Group();
  private readonly atmosphere = new AquariumAtmosphere();
  private readonly ownedTextures: THREE.Texture[] = [];
  private quality: RenderQuality = "balanced";
  private lastRender = 0;
  private visible = true;
  private visibilityObserver: IntersectionObserver | null = null;
  private readonly entities = new Map<string, THREE.Group>();
  private readonly waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x58a5bb, roughness: 0.12, metalness: 0.05,
    transparent: true, opacity: 0.075, depthWrite: false, side: THREE.DoubleSide
  });
  private readonly accentLight = new THREE.PointLight(0xb1e8d9, 17, 8);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.34);
  private readonly intersection = new THREE.Vector3();
  private readonly resize: ResizeObserver;
  private readonly handlers: SceneHandlers;
  private readonly isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private raf = 0;
  private elapsed = 0;
  private lastFrame = 0;
  private selectedId: string | null = null;
  private movingId: string | null = null;
  private current: AquariumDesign;
  private destroyed = false;

  constructor(private readonly container: HTMLElement, design: AquariumDesign, handlers: SceneHandlers) {
    this.current = design;
    this.handlers = handlers;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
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
    this.orbit.target.set(0, 1.4, 0);

    this.buildEnvironment();
    this.buildTank();
    this.tank.add(this.atmosphere.root);
    const weakDevice = window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 4) <= 4;
    this.setQuality(weakDevice ? "balanced" : "high");
    this.setDesign(design);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.addEventListener("pointerup", this.onPointerEnd);
    this.renderer.domElement.addEventListener("pointercancel", this.onPointerEnd);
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
    this.scene.background = new THREE.Color(0x1b3636);
    this.scene.fog = new THREE.FogExp2(0x1b3636, 0.014);
    const ambient = new THREE.HemisphereLight(0xc8f1e9, 0x3e4540, 1.3);
    this.scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffe4cd, 2.1);
    sun.position.set(-4, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(sun);
    this.accentLight.position.set(0, 2.7, 0.2);
    this.scene.add(this.accentLight);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x536d62, roughness: 0.94 });
    const ground = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 40), groundMaterial);
    ground.position.y = -0.43;
    ground.receiveShadow = true;
    this.scene.add(ground);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x304a47, roughness: 1 }));
    wall.position.set(0, 7, -9);
    this.scene.add(wall);
  }

  private buildTank(): void {
    this.scene.add(this.tank, this.stand);
    this.tank.add(this.objects, this.grid);
    this.stand.add(this.cabinet);
    const frame = new THREE.MeshStandardMaterial({ color: 0x16292b, roughness: 0.35, metalness: 0.48 });
    const sandTexture = this.makeSandTexture();
    const sand = new THREE.MeshStandardMaterial({
      color: 0xc7b08d, roughness: 1,
      map: sandTexture, bumpMap: sandTexture, bumpScale: 0.028
    });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xbcece6, side: THREE.DoubleSide,
      transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.05,
      metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.1, ior: 1.33 });
    const add = (target: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      target.add(mesh);
      return mesh;
    };
    add(this.stand, 4.55, 0.2, 1.95, 0, -0.05, 0, frame);
    for (const x of [-2.08, 2.08]) for (const z of [-0.78, 0.78]) {
      this.legMeshes.push(add(this.stand, 0.14, 0.74, 0.14, x, -0.45, z, frame));
    }
    const cabinetBody = add(this.cabinet, 4.34, 0.79, 1.78, 0, -0.47, 0, this.cabinetMaterial);
    cabinetBody.castShadow = true;
    for (const x of [-1.06, 1.06]) {
      add(this.cabinet, 2.06, .69, .05, x, -.47, .92, this.cabinetMaterial);
      add(this.cabinet, .07, .21, .08, x + (x < 0 ? .86 : -.86), -.48, .974, frame);
    }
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
    const mood = {
      natural: [0x1b3636, 0x58a5bb, 0x9ee5d5],
      evening: [0x101c29, 0x456f9b, 0x7eabcb],
      marine: [0x10304a, 0x2e92b8, 0x75d7e5]
    }[design.mood];
    this.scene.background = new THREE.Color(mood[0]);
    if (this.scene.fog instanceof THREE.FogExp2) this.scene.fog.color.setHex(mood[0]);
    this.waterMaterial.color.setHex(mood[1]);
    this.accentLight.color.setHex(mood[2]);
    this.accentLight.intensity = design.light / 4;
    this.atmosphere.setMood(design.mood, design.light);
    this.cabinet.visible = design.options.standType === "cabinet";
    this.legMeshes.forEach(leg=>{leg.visible=!this.cabinet.visible});
    this.cabinetMaterial.color.setHex({black:0x1c2928,oak:0xaa9074,walnut:0x584438}[design.options.finish]);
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

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    this.readPointer(e);
    const intersections = this.raycaster.intersectObjects([...this.entities.values()], true);
    const hit = intersections[0];
    if (!hit) { this.handlers.onSelect(null); return; }
    let ancestor: THREE.Object3D | null = hit.object;
    while (ancestor && !ancestor.userData.placementId) ancestor = ancestor.parent;
    const id = ancestor?.userData.placementId as string | undefined;
    if (!id) return;
    this.handlers.onSelect(id);
    this.movingId = id;
    this.orbit.enabled = false;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.movingId) return;
    this.readPointer(e);
    if (!this.raycaster.ray.intersectPlane(this.floorPlane, this.intersection)) return;
    const local = this.tank.worldToLocal(this.intersection.clone());
    const x = clamp(local.x / 1.8, -1, 1);
    const z = clamp(local.z / 0.69, -1, 1);
    const model = this.entities.get(this.movingId);
    if (model) model.position.set(x * 1.8, model.position.y, z * 0.69);
  };

  private onPointerEnd = (e: PointerEvent): void => {
    const id = this.movingId;
    this.movingId = null;
    this.orbit.enabled = true;
    if (!id) return;
    if (this.renderer.domElement.hasPointerCapture(e.pointerId)) this.renderer.domElement.releasePointerCapture(e.pointerId);
    const model = this.entities.get(id);
    const previous = this.current.placements.find(p => p.id === id);
    if (!model || !previous) return;
    const x = clamp(model.position.x / 1.8, -1, 1);
    const z = clamp(model.position.z / 0.69, -1, 1);
    const snapped = snapPosition(x, z, this.current);
    if (Math.abs(previous.x - snapped.x) > 0.001 || Math.abs(previous.z - snapped.z) > 0.001) this.handlers.onMove(id, snapped.x, snapped.z);
    else model.position.set(previous.x*1.8,model.position.y,previous.z*.69);
  };

  private resizeCanvas(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width < 1 || height < 1) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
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

  setQuality(quality: RenderQuality): void {
    this.quality = quality;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,
      quality === "high" ? 1.7 : 1.13));
    this.renderer.shadowMap.enabled = quality === "high";
    this.atmosphere.setQuality(quality);
    this.resizeCanvas();
  }

  private makeSandTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    const pixels = ctx.createImageData(192, 192);
    let seed = 1543;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i=0; i<pixels.data.length; i+=4) {
      const shade = rand() * 44 - 22;
      pixels.data[i] = 212 + shade;
      pixels.data[i+1] = 190 + shade;
      pixels.data[i+2] = 152 + shade;
      pixels.data[i+3] = 255;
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
    const geometry = new THREE.IcosahedronGeometry(0.028, 0);
    const material = new THREE.MeshStandardMaterial({
      color: 0xaaa89c, roughness: 1
    });
    const count = 135;
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const dummy = new THREE.Object3D();
    let seed = 91;
    const rand = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i=0; i<count; i++) {
      dummy.position.set((rand()-.5)*4.24, 0.30, (rand()-.5)*1.72);
      dummy.rotation.set(rand()*1.6, rand()*6.28, rand()*.9);
      const scale = .45 + rand() * 2.1;
      dummy.scale.set(scale, scale*.62, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.tank.add(mesh);
  }

  setCamera(view: "front" | "top" | "orbit"): void {
    const xyz = view === "front" ? [0, 3.1, 10] : view === "top" ? [0.01, 10, 0.05] : [7.2, 4.5, 9.5];
    this.camera.position.set(xyz[0], xyz[1], xyz[2]);
    this.orbit.update();
  }

  snapshotPng(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  private tick = (timestamp: number): void => {
    if (this.destroyed) return;
    const delta = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, 0.05) : 0;
    this.lastFrame = timestamp;
    if (!document.hidden && !this.isReducedMotion) this.elapsed += delta;
    const frameInterval = this.quality === "high" ? 16 : 32;
    if (document.hidden || !this.visible || timestamp - this.lastRender < frameInterval) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.lastRender = timestamp;
    if (!document.hidden) {
      if (!this.isReducedMotion) this.atmosphere.animate(delta);
      for (const p of this.current.placements) {
        if (assetById[p.assetId].category !== "fish") continue;
        const group = this.entities.get(p.id);
        if (!group) continue;
        const phase = p.id.length * 0.67;
        group.position.y = 1.1 + Math.sin(this.elapsed * 0.65 + phase) * 0.12;
        group.position.x = clamp(p.x * 1.8 + Math.sin(this.elapsed * 0.38 + phase) * 0.13, -1.8, 1.8);
        group.rotation.y = p.rotationY + Math.sin(this.elapsed * .8 + phase) * .22;
        const tail = group.getObjectByName("tail");
        if (tail) tail.rotation.y = Math.sin(this.elapsed * 7.3 + phase) * .3;
      }
      if (!this.isReducedMotion) {
        for (const p of this.current.placements) {
          if (assetById[p.assetId].category !== "plants") continue;
          const group = this.entities.get(p.id);
          if (!group) continue;
          group.traverse(child => {
            if (child.name !== "sway-leaf") return;
            const phase = Number(child.userData.swayPhase) || 0;
            const rotation = Number(child.userData.originalRotationZ) || 0;
            child.rotation.z = rotation + Math.sin(this.elapsed * 1.35 + phase) * .035;
          });
        }
      }
      this.orbit.update();
      this.renderer.render(this.scene, this.camera);
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    this.visibilityObserver?.disconnect();
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("pointerup", this.onPointerEnd);
    this.renderer.domElement.removeEventListener("pointercancel", this.onPointerEnd);
    this.orbit.dispose();
    this.atmosphere.dispose();
    disposeTree(this.scene);
    this.ownedTextures.forEach(texture => texture.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
