import * as THREE from "three";
export type RenderQuality = "balanced" | "high";

/** First-party procedural atmosphere. Not physical CFD or ray-traced water. */
export class AquariumAtmosphere {
  readonly root = new THREE.Group();
  private readonly caustics: THREE.ShaderMaterial;
  private readonly ripples: THREE.ShaderMaterial;
  private readonly motes: THREE.Points;
  private readonly beams: THREE.Mesh[] = [];
  private readonly meshes: THREE.Mesh[] = [];
  private readonly textures: THREE.Texture[] = [];
  private elapsed = 0;

  constructor(quality: RenderQuality = "balanced") {
    this.root.name = "Underwater atmosphere";
    this.caustics = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: .35 },
        uTint: { value: new THREE.Color(0xc5f8e8) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
      `,
      fragmentShader: `
        uniform float uTime;uniform float uPower;uniform vec3 uTint;
        varying vec2 vUv;
        void main(){
          vec2 p=vUv*vec2(16.0,8.0);
          float a=sin((p.x+sin(p.y*1.1+uTime*.27)*.56)*2.7+uTime*.62);
          float b=sin((p.y+sin(p.x*.85-uTime*.24)*.61)*3.5-uTime*.37);
          float c=sin((p.x+p.y)*2.3-uTime*.42);
          float intensity=pow(max(0.0,(a+b+c)/3.0*.5+.5),7.0);
          gl_FragColor=vec4(uTint,min(.53,intensity*uPower));
        }
      `,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const causticFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.38, 1.79), this.caustics);
    causticFloor.rotation.x = -Math.PI / 2;
    causticFloor.position.y = .296;
    causticFloor.renderOrder = 3;
    this.root.add(causticFloor); this.meshes.push(causticFloor);

    this.ripples = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: .025 },
        uTint: { value: new THREE.Color(0x95ddd3) },
        uOpacity: { value: .45 }
      },
      vertexShader: `
        uniform float uTime;uniform float uAmp;
        varying vec2 vUv;
        void main(){
          vUv=uv;vec3 p=position;
          p.z+=(sin(p.x*8.0+uTime*.85)*cos(p.y*5.3-uTime*.66)*.65+
                sin(p.x*13.0-p.y*7.0+uTime*1.05)*.35)*uAmp;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;uniform vec3 uTint;uniform float uOpacity;
        varying vec2 vUv;
        void main(){
          vec2 p=vUv*vec2(7.0,3.0);
          float waves=sin(p.x*4.2+uTime*.9)*cos(p.y*7.2-uTime*.56);
          float shine=pow(max(0.0,waves*.5+.5),8.0);
          vec3 c=mix(vec3(.02,.16,.18),uTint,.58+shine*.38);
          gl_FragColor=vec4(c,uOpacity*(.21+shine*.48));
        }
      `,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(4.42,1.83,48,24),this.ripples);
    surface.rotation.x=-Math.PI/2;
    surface.position.y=2.53;
    surface.renderOrder=4;
    this.root.add(surface); this.meshes.push(surface);

    // A few low-opacity beams. Additive blending is a lightweight light-scatter approximation.
    const rays = [
      { x:-1.27,z:-.33,angle:-.20,opacity:.09,r:.58 },
      { x:.08,z:.12,angle:.14,opacity:.068,r:.52 },
      { x:1.43,z:-.16,angle:-.16,opacity:.052,r:.48 }
    ];
    for(const r of rays){
      const material=new THREE.MeshBasicMaterial({
        color:0xbff4e3,transparent:true,opacity:r.opacity,
        depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
      });
      const beam=new THREE.Mesh(new THREE.CylinderGeometry(r.r*.22,r.r,2.22,16,1,true),material);
      beam.position.set(r.x,1.34,r.z);
      beam.rotation.z=r.angle;
      beam.renderOrder=1;
      this.beams.push(beam);
      this.root.add(beam);this.meshes.push(beam);
    }

    const pixels=new Uint8Array(16*16*4);
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const v=Math.max(0,1-Math.hypot((x-7.5)/7.5,(y-7.5)/7.5));
      const i=(y*16+x)*4;
      pixels[i]=210;pixels[i+1]=246;pixels[i+2]=236;
      pixels[i+3]=Math.round(Math.pow(v,2.1)*170);
    }
    const texture=new THREE.DataTexture(pixels,16,16,THREE.RGBAFormat);
    texture.needsUpdate=true;
    this.textures.push(texture);
    const n=120,positions=new Float32Array(n*3),drift=new Float32Array(n*3);
    let seed=173;
    const rnd=()=>{seed=(seed*48271)%2147483647;return(seed-1)/2147483646};
    for(let i=0;i<n;i++){
      positions[i*3]=(rnd()-.5)*4.18;
      positions[i*3+1]=.37+rnd()*1.94;
      positions[i*3+2]=(rnd()-.5)*1.69;
      drift[i*3]=rnd()*6.28;
      drift[i*3+1]=.1+rnd()*.3;
      drift[i*3+2]=rnd()*6.28;
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute("position",new THREE.BufferAttribute(positions,3));
    geom.setAttribute("drift",new THREE.BufferAttribute(drift,3));
    const particleMaterial=new THREE.ShaderMaterial({
      uniforms: {
        uTime:{value:0},
        uAlpha:{value:.5},
        uTexture:{value:texture}
      },
      vertexShader: `
        uniform float uTime;attribute vec3 drift;varying float vLight;
        void main(){
          vec3 p=position;
          p.x+=sin(uTime*drift.y+drift.x)*.06;
          p.y+=sin(uTime*drift.y*.75+drift.z)*.08;
          vec4 mv=modelViewMatrix*vec4(p,1.0);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(33.0/max(2.0,-mv.z),1.5,7.0);
          vLight=.55+sin(uTime*drift.y+drift.x)*.2;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;uniform float uAlpha;
        varying float vLight;
        void main(){
          vec4 c=texture2D(uTexture,gl_PointCoord);
          gl_FragColor=vec4(c.rgb,c.a*uAlpha*vLight);
        }
      `,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
    });
    this.motes=new THREE.Points(geom,particleMaterial);
    this.motes.renderOrder=2;
    this.root.add(this.motes);

    const reflectionMaterial=new THREE.MeshBasicMaterial({
      color:0xe4fff9,transparent:true,opacity:.055,depthWrite:false,
      side:THREE.DoubleSide
    });
    for(const [x,w] of [[-1.8,.06],[-1.54,.025],[1.54,.035]]){
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,2.12),reflectionMaterial);
      pane.position.set(x,1.36,.978);
      pane.rotation.z=-.14;
      pane.renderOrder=6;
      this.root.add(pane);this.meshes.push(pane);
    }
    this.setQuality(quality);
  }

  setQuality(q: RenderQuality):void{
    const high=q==="high";
    this.caustics.uniforms.uPower.value=high?.37:.19;
    this.ripples.uniforms.uAmp.value=high?.026:.009;
    (this.motes.material as THREE.ShaderMaterial).uniforms.uAlpha.value=high?.67:.25;
    this.motes.geometry.setDrawRange(0,high?120:55);
    this.beams.forEach((b,i)=>{b.visible=high||i===0;(b.material as THREE.MeshBasicMaterial).opacity=high?[.09,.068,.052][i]:.035});
  }
  setMood(mood:"natural"|"evening"|"marine", light:number):void{
    const palette={
      natural:[0x95ddd3,0xc5f8e8,0xbef8e5],
      evening:[0x6fa8c2,0x9ebce8,0x8bc0e2],
      marine:[0x68c4dc,0xc0f6ff,0x84d4ec]
    }[mood];
    this.ripples.uniforms.uTint.value.setHex(palette[0]);
    this.caustics.uniforms.uTint.value.setHex(palette[1]);
    this.beams.forEach(b=>(b.material as THREE.MeshBasicMaterial).color.setHex(palette[2]));
    this.ripples.uniforms.uOpacity.value=.16+light/225;
  }
  animate(dt:number):void{
    this.elapsed+=dt;
    this.caustics.uniforms.uTime.value=this.elapsed;
    this.ripples.uniforms.uTime.value=this.elapsed;
    (this.motes.material as THREE.ShaderMaterial).uniforms.uTime.value=this.elapsed;
  }
  dispose():void{
    const materials=new Set<THREE.Material>();
    this.meshes.forEach(m=>{
      m.geometry.dispose();
      for(const material of Array.isArray(m.material)?m.material:[m.material]) materials.add(material);
    });
    materials.add(this.caustics);materials.add(this.ripples);
    this.motes.geometry.dispose();
    materials.add(this.motes.material as THREE.Material);
    materials.forEach(mat=>mat.dispose());
    this.textures.forEach(tex=>tex.dispose());
    this.root.clear();
  }
}
