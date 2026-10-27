import { describeFindings, roomCandidates, type Detection, type RoomCandidate, type RoomRect } from "./placement";
import { heatmapRGBA, type DepthField } from "./depthFusion";
import type { RelativeDepthMap } from "./depthInference";
import {boundedRoomPhotoDimensions} from "./photoSafety";
import {boundedOverlay,moveOverlay,resizeOverlay,arrowOverlay} from "./roomInteractionV29";

export interface RoomPlannerCallbacks {
  captureDesign():string|null;
  aspectRatio():number;
}
export class RoomPlanner {
  private root:HTMLElement;
  private photoCanvas:HTMLCanvasElement;
  private overlay:HTMLDivElement;
  private detectionCanvas:HTMLCanvasElement;
  private depthCanvas:HTMLCanvasElement;
  private depthField:RelativeDepthMap | null=null;
  private detectionBackend="";
  private detectorRuntimeMs=0;
  private photoRevision=0;
  private depthRunning=false;
  private photoPending=false;
  private disposed=false;
  private detections:Detection[]=[];
  private candidates:RoomCandidate[]=[];
  private imageWidth=0;
  private imageHeight=0;
  private active:RoomRect={x:.32,y:.45,width:.36,height:.29};
  private drag:{pointerId:number;x:number;y:number;startX:number;startY:number}|null=null;
  private drawing=false;
  private reportReady=false;

  constructor(host:HTMLElement,private callbacks:RoomPlannerCallbacks){
    host.innerHTML=`
    <div class="room-heading">
      <div><span class="eyebrow">04B / Multimodal spatial intelligence</span>
        <h2>Your room. <em>A new perspective.</em></h2>
        <p>Two real neural models can analyse your photograph: object recognition identifies furniture, while monocular depth estimates relative scene structure. They work with an explainable spatial-ranking algorithm.</p></div>
      <span class="room-badge">PHOTO-PRIVATE · VISUAL PREVIEW</span>
    </div>
    <div class="room-workspace">
      <div class="room-visual">
        <div class="upload-intro" id="roomEmpty">
          <span class="room-glyph" aria-hidden="true">⌂</span>
          <h3>Begin with your space.</h3><p>Choose a photo showing the room and visible furniture. You control what is analysed.</p>
          <label class="room-upload primary" for="roomFile">Choose room photograph</label>
          <p class="room-privacy">JPEG, PNG or WebP · up to 8 MB · Image stays in this browser</p>
        </div>
        <div class="room-photo" id="roomPhoto" hidden>
          <canvas id="roomPhotoCanvas" class="room-image" aria-label="Uploaded room preview"></canvas>
          <canvas id="roomDepthCanvas" class="room-depth" aria-hidden="true" hidden></canvas>
          <canvas id="roomBoxes" class="room-boxes" aria-hidden="true"></canvas>
          <div class="tank-projection" id="tankProjection" role="img" tabindex="0" aria-label="Illustrative aquarium overlay. Use arrow keys to move, Shift with arrows for larger steps.">
            <img id="aquariumConcept" alt="Preview captured from your 3D aquarium design">
            <span>YOUR AQUARIUM CONCEPT</span>
          </div>
          <span class="room-hint">Drag the aquarium · adjust scale below · approximate overlay only</span>
        </div>
        <div class="room-toolbar">
          <input id="roomFile" type="file" accept="image/jpeg,image/png,image/webp" hidden>
          <label class="subtle room-file-again" for="roomFile">Change photo</label>
          <button class="subtle" id="roomRefresh" type="button">Refresh 3D design</button>
           <button class="subtle" id="roomRemove" type="button" disabled>Clear photo and analysis</button>
          <button class="subtle" id="roomExport" type="button" disabled>Save room mock-up</button>
        </div>
      </div>
      <div class="room-insights">
        <span class="eyebrow">AI-assisted placement</span><h3>Understand the space.</h3>
        <p class="ai-description">COCO-SSD identifies common objects. Depth Anything V2 estimates photo-relative depth. Our separately implemented spatial algorithm combines these signals into *visual* placement suggestions—not engineering approvals.</p>
        <button class="primary" type="button" id="roomAnalyze" disabled>Analyse room with AI</button>
        <div class="ai-state" id="roomStatus" role="status" aria-live="polite">Upload a photograph to enable AI analysis.</div>
        <section class="depth-lab" aria-label="Optional relative depth model">
          <span class="eyebrow">02 / Depth Anything V2 · pretrained model</span>
          <h4>Reveal the room’s layers.</h4>
          <p>Opt in to a substantial model download (27 MB of weights plus runtime) to estimate <strong>relative</strong> scene depth. This cannot calculate centimetres, identify load-bearing surfaces, or prove installation clearance.</p>
          <label class="depth-opt"><input type="checkbox" id="depthConsent"> I understand a substantial model will download from Hugging Face; my photo stays on this device.</label>
          <label class="depth-backend" for="depthBackend">Inference mode
            <select id="depthBackend"><option value="wasm">Compatible · CPU/WASM</option><option value="webgpu">Accelerated · WebGPU (fallback to CPU)</option></select>
          </label>
          <button class="primary" type="button" id="depthAnalyze" disabled>Estimate relative depth</button>
          <div id="depthStatus" class="depth-status" role="status" aria-live="polite">Choose a room photo and opt in to the model download.</div>
          <div class="depth-results" id="depthResults" hidden>
            <p id="depthMetrics"></p>
            <div class="depth-views" role="group" aria-label="Room visualisation mode">
              <button type="button" id="showPhoto" class="depth-view active" aria-pressed="true">Room photo</button>
              <button type="button" id="showDepth" class="depth-view" aria-pressed="false">Relative depth heatmap</button>
            </div>
            <div class="depth-legend"><span>Lower model output</span><span class="depth-legend-strip"></span><span>Higher model output</span></div>
            <p class="depth-warning">Colours compare model predictions <strong>within this photo only</strong>. They are not measurements or universal near/far distances.</p>
            <button class="subtle" type="button" id="exportEvidence">Export photo-free AI analysis report (JSON)</button>
          </div>
        </section>
        <div class="ai-findings" id="roomFindings" hidden>
          <div class="ai-summary" id="aiSummary"></div>
          <div class="ai-detected" id="aiDetected"></div>
          <div class="candidate-heading">Suggested visual compositions</div>
          <div id="roomCandidates" class="candidate-list"></div>
        </div>
        <label class="overlay-scale">Mock-up width <output id="roomScaleOutput">36% of image</output></label>
        <input id="roomScale" type="range" min="18" max="70" value="36" aria-label="Visual size of aquarium in room image">
         <div class="room-nudge-controls" id="roomNudge" hidden role="group" aria-label="Move the illustrative overlay">
           <button class="subtle" type="button" data-room-move="up" aria-label="Move aquarium overlay up">↑</button>
           <button class="subtle" type="button" data-room-move="left" aria-label="Move aquarium overlay left">←</button>
           <button class="subtle" type="button" data-room-move="down" aria-label="Move aquarium overlay down">↓</button>
           <button class="subtle" type="button" data-room-move="right" aria-label="Move aquarium overlay right">→</button>
           <button class="subtle" type="button" data-room-move="reset" aria-label="Reset illustrative overlay position">Reset position</button>
         </div>
        <div class="ai-boundary"><b>What this AI does—and doesn't do</b>
        <p><strong>Learned inference:</strong> Detects common furnishings using a pretrained computer-vision model. <strong>Our algorithm:</strong> Scores image regions to reduce overlap with detected furnishings.</p>
        <p><strong>Still not supported:</strong> Metric 3D reconstruction, actual installation fit, wall or floor load tests, electrical inspection, or scene-specific image generation. Relative depth may fail on mirrors, textureless walls and dim scenes.</p></div>
      </div>
    </div>`;
    this.root=host;
    this.photoCanvas=this.el<HTMLCanvasElement>("roomPhotoCanvas");
    this.detectionCanvas=this.el<HTMLCanvasElement>("roomBoxes");
    this.depthCanvas=this.el<HTMLCanvasElement>("roomDepthCanvas");
    this.overlay=this.el<HTMLDivElement>("tankProjection");
    this.bind();
  }

  private el<T extends HTMLElement>(id:string):T {const e=this.root.querySelector<T>("#"+id);if(!e)throw new Error("Room planner missing "+id);return e}
  private status(text:string,kind:"normal"|"error"|"success"="normal"):void{
    const el=this.el<HTMLDivElement>("roomStatus");el.textContent=text;el.dataset.kind=kind;
  }
  private async photoSelected(file:File):Promise<void>{
    if(this.disposed)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||
       file.size<1||file.size>8*1024*1024){
      this.status("Choose a JPEG, PNG or WebP photo between 1 byte and 8 MB.","error");return;
    }
    // Invalidate both AI pipelines immediately, before awaiting any decoding.
    // Otherwise a slow earlier decode or inference could overwrite a newer photo.
    const revision=++this.photoRevision;
    this.photoPending=true;
    this.el<HTMLButtonElement>("roomAnalyze").disabled=true;
    this.el<HTMLButtonElement>("depthAnalyze").disabled=true;
    this.el<HTMLButtonElement>("roomExport").disabled=true;
    this.status("Preparing the photograph locally in this browser…");
    let bitmap:ImageBitmap|null=null;
    try{
      bitmap=await createImageBitmap(file);
      if(this.disposed||revision!==this.photoRevision)return;
      const dimensions=boundedRoomPhotoDimensions(bitmap.width,bitmap.height);
      const ctx=this.photoCanvas.getContext("2d",{alpha:false});
      if(!ctx)throw Error("2D Canvas unavailable");
      this.photoCanvas.width=this.detectionCanvas.width=dimensions.width;
      this.photoCanvas.height=this.detectionCanvas.height=dimensions.height;
      ctx.drawImage(bitmap,0,0,dimensions.width,dimensions.height);
      this.imageWidth=dimensions.width;
      this.imageHeight=dimensions.height;
      const area=this.el<HTMLDivElement>("roomPhoto");
      area.style.aspectRatio=this.imageWidth+" / "+this.imageHeight;
      area.hidden=false;
      this.el<HTMLDivElement>("roomEmpty").hidden=true;
      this.el<HTMLDivElement>("roomNudge").hidden=false;
      this.el<HTMLButtonElement>("roomRemove").disabled=false;
      this.el<HTMLButtonElement>("roomExport").disabled=false;
      this.detections=[];this.candidates=[];this.reportReady=false;
      this.depthField=null;
      this.detectionBackend="";
      this.detectorRuntimeMs=0;
      this.depthCanvas.hidden=true;
      this.el<HTMLDivElement>("depthResults").hidden=true;
      this.el<HTMLDivElement>("depthStatus").textContent="Photo ready. Confirm the model-download notice to enable relative depth inference.";
      this.el<HTMLButtonElement>("depthAnalyze").disabled=
        !this.el<HTMLInputElement>("depthConsent").checked||this.depthRunning;
      this.setDepthView(false);
      this.el<HTMLDivElement>("roomFindings").hidden=true;
      this.el<HTMLButtonElement>("roomAnalyze").disabled=this.drawing;
      this.refreshComposition();
      this.drawDetections();
      this.drawOverlay();
      this.status("Photo ready. Press Analyse room with AI to run the trained object detector locally.");
    }catch(error){
      if(this.disposed||revision!==this.photoRevision)return;
      this.status(error instanceof Error&&/too large/.test(error.message)?
        error.message:"Could not decode this photo. Try a smaller JPEG, PNG or WebP.","error");
      console.error("Room photo decode failed",error);
      // The preceding photo, if any, remains usable; failed images cannot
      // silently replace it or leak partial ML results.
      this.el<HTMLButtonElement>("roomAnalyze").disabled=!this.imageWidth||this.drawing;
      this.el<HTMLButtonElement>("roomExport").disabled=!this.imageWidth;
      this.el<HTMLButtonElement>("depthAnalyze").disabled=
        !this.imageWidth||this.depthRunning||!this.el<HTMLInputElement>("depthConsent").checked;
    }finally{
      bitmap?.close();
      if(revision===this.photoRevision)this.photoPending=false;
    }
  }

  /** Remove loaded room pixels and derived evidence from displayed canvases.
   * Already-started local ML inference/model downloads may finish in memory;
   * photoRevision makes their eventual callbacks and results stale.
   */
  private clearPhoto():void{
    if(this.disposed)return;
    ++this.photoRevision;
    this.photoPending=false;
    this.depthField=null;
    this.detections=[];
    this.candidates=[];
    this.reportReady=false;
    this.detectionBackend="";
    this.detectorRuntimeMs=0;
    this.imageWidth=0;
    this.imageHeight=0;
    this.drag=null;
    for(const canvas of [this.photoCanvas,this.detectionCanvas,this.depthCanvas]){
      canvas.width=1;canvas.height=1;
    }
    this.el<HTMLImageElement>("aquariumConcept").removeAttribute("src");
    this.el<HTMLDivElement>("roomPhoto").hidden=true;
    this.el<HTMLDivElement>("roomEmpty").hidden=false;
    this.el<HTMLDivElement>("roomNudge").hidden=true;
    this.el<HTMLDivElement>("roomFindings").hidden=true;
    this.el<HTMLDivElement>("depthResults").hidden=true;
    this.depthCanvas.hidden=true;
    this.el<HTMLInputElement>("roomFile").value="";
    this.el<HTMLInputElement>("depthConsent").checked=false;
    this.el<HTMLButtonElement>("roomAnalyze").disabled=true;
    this.el<HTMLButtonElement>("depthAnalyze").disabled=true;
    this.el<HTMLButtonElement>("roomRemove").disabled=true;
    this.el<HTMLButtonElement>("roomExport").disabled=true;
    this.el<HTMLDivElement>("depthStatus").textContent="No room photo loaded. Depth download consent has been reset.";
    this.active={x:.32,y:.45,width:.36,height:.29};
    this.setDepthView(false);
    this.drawOverlay();
    this.status("Photo and analysis cleared from this page. Previously downloaded files remain under your device control; work already running may finish privately in memory.");
  }

  /** Model inference always receives a frozen, in-browser copy of the chosen
   * room photo, never the mutable canvas that can be replaced mid-request. */
  private frozenPhoto(maxEdge:number):HTMLCanvasElement{
    if(this.disposed||this.photoPending||!this.imageWidth||!this.imageHeight)
      throw Error("No stable room photograph is available");
    const down=Math.min(1,maxEdge/Math.max(this.imageWidth,this.imageHeight));
    const photo=document.createElement("canvas");
    photo.width=Math.max(1,Math.round(this.imageWidth*down));
    photo.height=Math.max(1,Math.round(this.imageHeight*down));
    const ctx=photo.getContext("2d");
    if(!ctx)throw Error("Canvas unavailable");
    ctx.drawImage(this.photoCanvas,0,0,photo.width,photo.height);
    return photo;
  }
  private drawDetections():void {
    const ctx=this.detectionCanvas.getContext("2d");if(!ctx)return;
    const {width,height}=this.detectionCanvas;ctx.clearRect(0,0,width,height);
    for(const d of this.detections){
      const [x,y,w,h]=d.bbox,px=x*width,py=y*height,pw=w*width,ph=h*height;
      ctx.strokeStyle="rgba(193,241,208,.92)";ctx.lineWidth=Math.max(2,width/440);ctx.strokeRect(px,py,pw,ph);
      const caption=d.label+" · "+Math.round(d.score*100)+"%";
      ctx.font="700 "+Math.max(12,width/65)+"px sans-serif";
      const tw=ctx.measureText(caption).width;
      const labelY=Math.max(0,py-26);
      ctx.fillStyle="rgba(8,45,39,.88)";
      ctx.fillRect(px,labelY,tw+16,23);
      ctx.fillStyle="#f5fff8";ctx.fillText(caption,px+8,labelY+16);
    }
  }
  private refreshComposition():void{
    const snapshot=this.callbacks.captureDesign();
    if(snapshot){
      this.el<HTMLImageElement>("aquariumConcept").src=snapshot;
    }else{
      this.el<HTMLImageElement>("aquariumConcept").removeAttribute("src");
      this.el<HTMLImageElement>("aquariumConcept").alt="3D model unavailable; visual placeholder only";
    }
  }
  private drawOverlay():void {
    this.active=boundedOverlay(this.active);
    this.overlay.style.left=(this.active.x*100)+"%";
    this.overlay.style.top=(this.active.y*100)+"%";
    this.overlay.style.width=(this.active.width*100)+"%";
    this.overlay.style.height=(this.active.height*100)+"%";
    const slider=this.el<HTMLInputElement>("roomScale");
    slider.value=String(Math.round(this.active.width*100));
    this.el<HTMLOutputElement>("roomScaleOutput").textContent=Math.round(this.active.width*100)+"% of image";
  }
  private setCandidate(c:RoomCandidate):void {
    this.active={...c.rect};this.drawOverlay();
    this.root.querySelectorAll<HTMLButtonElement>("[data-candidate]").forEach(b=>{
      const active=b.dataset.candidate===c.id;
      b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));
    });
    this.status("Visual placement selected: "+c.id+". Drag it to experiment. Manufacturer must assess real-world suitability.","success");
  }
  private showFindings(backend:string,runtimeMs:number):void{
    const summary=this.el<HTMLDivElement>("aiSummary");
    const observed=describeFindings(this.detections);
    const counts=this.detections.length;
    const heading=this.el<HTMLDivElement>("roomCandidates").previousElementSibling;
    if(heading)heading.textContent=this.depthField?"Depth-informed visual compositions":counts?"Object-aware visual compositions":"Generic visual compositions · no furniture recognised";
    summary.replaceChildren();
    const b=document.createElement("b");b.textContent=backend==="not run"?"Furniture detector not run · depth inference only":counts+" detected object"+(counts===1?"":"s")+" · "+backend.toUpperCase()+" object inference · "+(runtimeMs/1000).toFixed(1)+"s";
    const p=document.createElement("p");
    p.textContent="These confidence percentages describe object recognition, NOT certainty that an aquarium fits.";
    summary.append(b,p);
    const found=this.el<HTMLDivElement>("aiDetected");found.replaceChildren();
    observed.forEach(text=>{const p=document.createElement("p");p.textContent=text;found.append(p)});
    const target=this.el<HTMLDivElement>("roomCandidates");target.replaceChildren();
    for(let i=0;i<this.candidates.length;i++){
      const c=this.candidates[i];
      const button=document.createElement("button");
      button.type="button";
      button.dataset.candidate=c.id;
      button.className="candidate"+(i===0?" active":"");
      button.setAttribute("aria-pressed",String(i===0));
      const heading=document.createElement("strong");heading.textContent=(i+1)+". "+c.id;
      const desc=document.createElement("span");desc.textContent=c.explanation;
      const small=document.createElement("small");small.textContent=c.depthEvidence?
        "Depth consistency index: "+Math.round(c.depthEvidence.consistency*100)+"/100 · image-only, not confidence or physical fit":
        "Ranked by visible furniture overlap · not a safety or fit score";
      button.append(heading,desc,small);
      button.addEventListener("click",()=>this.setCandidate(c));
      target.append(button);
    }
    this.el<HTMLDivElement>("roomFindings").hidden=false;
  }


  private setDepthView(showDepth:boolean):void{
    const canShow=Boolean(showDepth&&this.depthField);
    this.depthCanvas.hidden=!canShow;
    for(const [id,on] of [["showPhoto",!canShow],["showDepth",canShow]] as const){
      const button=this.el<HTMLButtonElement>(id);
      button.classList.toggle("active",on);
      button.setAttribute("aria-pressed",String(on));
    }
  }

  private showDepthMap(field:RelativeDepthMap):void{
    this.depthCanvas.width=field.width;
    this.depthCanvas.height=field.height;
    const context=this.depthCanvas.getContext("2d");
    if(!context)throw new Error("Depth visualisation cannot allocate Canvas");
    const pixels=heatmapRGBA(field);
    const imageBytes = new Uint8ClampedArray(pixels.length);
    imageBytes.set(pixels);
    context.putImageData(new ImageData(imageBytes,field.width,field.height),0,0);
    this.el<HTMLDivElement>("depthResults").hidden=false;
    const text=field.lowVariation
      ?"The model produced very little usable depth variation. Depth signals are not used to rank placement suggestions."
      :"The learned model produced a relative depth field. Candidate rankings combine this depth signal with visible-object overlap (when detected).";
    this.el<HTMLParagraphElement>("depthMetrics").textContent=
      "Depth Anything V2 Small · "+field.width+" × "+field.height+
      " predicted pixels · "+field.backend.toUpperCase()+
      " · "+(field.runtimeMs/1000).toFixed(1)+" s. "+text;
    this.setDepthView(true);
  }

  private bindDepth():void{
    const consent=this.el<HTMLInputElement>("depthConsent");
    const button=this.el<HTMLButtonElement>("depthAnalyze");
    consent.addEventListener("change",()=>{
      button.disabled=!consent.checked||!this.imageWidth||this.depthRunning||this.photoPending;
      this.el<HTMLDivElement>("depthStatus").textContent=consent.checked
        ?"Ready for a separate, opt-in neural depth inference. The first run may download a large model and take time."
        :"Depth model download not authorised.";
    });
    this.el<HTMLButtonElement>("showPhoto").addEventListener("click",()=>this.setDepthView(false));
    this.el<HTMLButtonElement>("showDepth").addEventListener("click",()=>this.setDepthView(true));
    button.addEventListener("click",async()=>{
      if(!this.imageWidth||!consent.checked||this.depthRunning||this.photoPending||this.disposed)return;
      this.depthRunning=true;
      button.disabled=true;
      const revision=this.photoRevision;
      const output=this.el<HTMLDivElement>("depthStatus");
      output.dataset.kind="normal";
      output.textContent="Preparing real depth inference…";
      try{
        // The heavy Transformers.js runtime and model are NOT imported until
        // the user explicitly approves the download and requests analysis.
        const photo=this.frozenPhoto(1180);
        const {estimateRelativeDepth}=await import("./depthInference");
        const result=await estimateRelativeDepth(photo,{
          preferWebGPU:this.el<HTMLSelectElement>("depthBackend").value==="webgpu",
          onProgress:message=>{if(!this.disposed&&revision===this.photoRevision)output.textContent=message}
        });
        if(this.disposed||revision!==this.photoRevision)return;
        this.depthField=result;
        this.showDepthMap(result);
        this.candidates=roomCandidates(this.detections,
          this.imageWidth/this.imageHeight,this.callbacks.aspectRatio(),result);
        if(this.candidates[0])this.active={...this.candidates[0].rect};
        this.drawOverlay();
        this.showFindings(this.detectionBackend||"not run",this.detectorRuntimeMs);
        this.reportReady=true;
        output.textContent=result.lowVariation
          ?"Depth inference completed, but the scene had insufficient depth contrast for ranking."
          :"Relative depth inference completed. See the heatmap and the updated visual-placement ranking.";
        output.dataset.kind="success";
      }catch(error){
        if(!this.disposed&&revision===this.photoRevision){
          console.error("Pretrained depth model unavailable",error);
          output.textContent="Depth analysis could not complete. Model downloads, memory or browser graphics may be unavailable. The furniture-aware 4A planner still works.";
          output.dataset.kind="error";
        }
      }finally{
        this.depthRunning=false;
        if(!this.disposed)button.disabled=!consent.checked||!this.imageWidth||this.photoPending;
      }
    });
    this.el<HTMLButtonElement>("exportEvidence").addEventListener("click",()=>{
      if(!this.depthField)return;
      // This contains predictions and coarse room-layout metadata, not
      // the photograph. Only exported on an explicit customer request.
      const report={
        description:"AQUAFORM 4B experimental ML evidence. Not a real-world suitability report.",
        depthModel:this.depthField.model,
        depthBackend:this.depthField.backend,
        depthRuntimeMs:this.depthField.runtimeMs,
        normalizedDepthDimensions:[this.depthField.width,this.depthField.height],
        hasUsableDepthVariation:!this.depthField.lowVariation,
        objectDetectionBackend:this.detectionBackend||"not run",
        detectionRuntimeMs:this.detectorRuntimeMs,
        detections:this.detections,
        suggestions:this.candidates.map(c=>({
          id:c.id,visualPreferenceIndex:c.score,depthEvidence:c.depthEvidence??null,
          warning:"No metric distance, load or engineering data"
        }))
      };
      const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");a.href=url;a.download="aquaform-ai-analysis.json";
      a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }

  private bind():void{
    this.el<HTMLInputElement>("roomFile").addEventListener("change",e=>{
      const input=e.target as HTMLInputElement;
      const file=input.files?.[0];
      input.value=""; // Allow reselecting the same file after an error.
      if(file)void this.photoSelected(file);
    });
    this.el<HTMLButtonElement>("roomAnalyze").addEventListener("click",async()=>{
      if(this.drawing||this.photoPending||this.disposed||!this.imageWidth)return;
      this.drawing=true;
      const button=this.el<HTMLButtonElement>("roomAnalyze");
      button.disabled=true;
      const revision=this.photoRevision;
      try{
        // Lazy model import keeps neural libraries out of the main 3D bundle.
        const input=this.frozenPhoto(640);
        const {detectRoom}=await import("./roomVision");
        const result=await detectRoom(input,msg=>{
          if(!this.disposed&&revision===this.photoRevision)this.status(msg);
        });
        if(this.disposed||revision!==this.photoRevision)return;
        this.detections=result.detections;
        this.detectionBackend=result.backend;
        this.detectorRuntimeMs=result.runtimeMs;
        this.drawDetections();
        this.candidates=roomCandidates(this.detections,this.imageWidth/this.imageHeight,this.callbacks.aspectRatio(),this.depthField ?? undefined);
        if(this.candidates[0])this.active={...this.candidates[0].rect};
        this.drawOverlay();
        this.showFindings(result.backend,result.runtimeMs);
        this.reportReady=true;
        this.status(this.detections.length>0?"Neural inference complete: "+this.detections.length+" detected objects. Inspect confidence and review candidate placements.":"Neural inference completed but recognised no supported furniture. Suggested locations are generic, NOT verified as clear or safe.","success");
      }catch(error){
        if(!this.disposed&&revision===this.photoRevision){
          console.error("Local vision failed",error);
          this.status("AI could not run on this device or connection. Your photo was not uploaded. You can still drag the mock-up manually.","error");
        }
      }finally{
        this.drawing=false;
        if(!this.disposed)button.disabled=this.photoPending||!this.imageWidth;
      }
    });
    this.bindDepth();
    this.el<HTMLButtonElement>("roomRefresh").addEventListener("click",()=>{
      this.refreshComposition();
      this.status("Refreshed the room concept using your current 3D aquarium design.");
    });
    this.el<HTMLButtonElement>("roomRemove").addEventListener("click",()=>this.clearPhoto());
    this.overlay.addEventListener("keydown",event=>{
      if(!this.imageWidth||this.photoPending||this.disposed)return;
      const next=arrowOverlay(this.active,event.key,event.shiftKey);
      if(!next)return;
      event.preventDefault();
      this.active=next;
      this.drawOverlay();
      this.status("Aquarium mock-up moved on the picture. Placement is visual only; not a measurement.");
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-room-move]").forEach(button=>{
      button.addEventListener("click",()=>{
        if(!this.imageWidth||this.photoPending||this.disposed)return;
        const action=button.dataset.roomMove;
        const key=action==="up"?"ArrowUp":
          action==="down"?"ArrowDown":
          action==="left"?"ArrowLeft":
          action==="right"?"ArrowRight":null;
        if(button.dataset.roomMove==="reset"){
          this.active={x:.32,y:.45,width:.36,height:.29};
          this.drawOverlay();
        }else if(key){
          const next=arrowOverlay(this.active,key);
          if(next){this.active=next;this.drawOverlay();}
        }
        this.status("Room placement adjusted locally. No real-world clearance or support has been verified.");
      });
    });
    this.el<HTMLInputElement>("roomScale").addEventListener("input",e=>{
      const w=Math.max(.18,Math.min(.70,Number((e.target as HTMLInputElement).value)/100));
      this.active=resizeOverlay(this.active,w,this.callbacks.aspectRatio()||1.7);
      this.drawOverlay();
    });
    this.overlay.addEventListener("pointerdown",e=>{
      if(!this.imageWidth||this.photoPending||this.disposed)return;
      if(e.pointerType==="mouse"&&e.button!==0)return;
      if(this.drag){
        // A second finger cancels rather than accidentally committing a move.
        const original=this.drag;
        this.active=moveOverlay({...this.active,x:original.startX,y:original.startY},0,0);
        this.drag=null;
        if(this.overlay.hasPointerCapture(original.pointerId))
          this.overlay.releasePointerCapture(original.pointerId);
        this.drawOverlay();
        return;
      }
      e.preventDefault();
      this.drag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,
        startX:this.active.x,startY:this.active.y};
      this.overlay.setPointerCapture(e.pointerId);
    });
    this.overlay.addEventListener("pointermove",e=>{
      if(!this.drag||this.drag.pointerId!==e.pointerId)return;
      const area=this.el<HTMLDivElement>("roomPhoto").getBoundingClientRect();
      if(area.width<1||area.height<1)return;
      this.active=moveOverlay({...this.active,x:this.drag.startX,y:this.drag.startY},
        (e.clientX-this.drag.x)/area.width,
        (e.clientY-this.drag.y)/area.height);
      this.drawOverlay();
    });
    this.overlay.addEventListener("pointerup",e=>{
      if(this.drag?.pointerId===e.pointerId)this.drag=null;
    });
    this.overlay.addEventListener("pointercancel",e=>{
      if(this.drag?.pointerId!==e.pointerId)return;
      this.active=moveOverlay({...this.active,x:this.drag.startX,y:this.drag.startY},0,0);
      this.drag=null;
      this.drawOverlay();
    });
    this.el<HTMLButtonElement>("roomExport").addEventListener("click",()=>this.exportPreview());
  }

  private async exportPreview():Promise<void>{
    if(this.disposed||this.photoPending)return;
    if(!this.imageWidth){this.status("Choose a photo first.","error");return}
    const canvas=document.createElement("canvas");canvas.width=this.imageWidth;canvas.height=this.imageHeight;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    ctx.drawImage(this.photoCanvas,0,0);
    const x=this.active.x*canvas.width,y=this.active.y*canvas.height,w=this.active.width*canvas.width,h=this.active.height*canvas.height;
    const image=this.el<HTMLImageElement>("aquariumConcept");
    if(image.complete&&image.naturalWidth){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(image,x,y,w,h);ctx.restore()}
    else {const gradient=ctx.createLinearGradient(x,y,x,y+h);gradient.addColorStop(0,"#589d9b");gradient.addColorStop(1,"#184654");ctx.fillStyle=gradient;ctx.fillRect(x,y,w,h)}
    ctx.strokeStyle="#d9f7e8";ctx.lineWidth=4;ctx.strokeRect(x,y,w,h);
    ctx.fillStyle="rgba(10,40,36,.89)";ctx.fillRect(0,canvas.height-42,canvas.width,42);
    ctx.fillStyle="#effff4";ctx.font="bold 15px sans-serif";ctx.fillText("AQUAFORM · CONCEPTUAL ROOM OVERLAY · NOT ACTUAL SIZE",15,canvas.height-15);
    const revision=this.photoRevision;
    const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));
    if(this.disposed||this.photoPending||this.photoRevision!==revision)return;
    if(!png){this.status("Image export was not available on this browser.","error");return;}
    const url=URL.createObjectURL(png);
    try{
      const link=document.createElement("a");
      link.download="aquaform-room-concept.png";link.href=url;link.click();
      this.status("Saved the conceptual overlay to your device. It is not a calibrated installation image.","success");
    }finally{setTimeout(()=>URL.revokeObjectURL(url),3000);}
  }
  dispose():void{
    if(this.disposed)return;
    this.clearPhoto(); // Wipe the displayed room canvases before detaching DOM.
    this.disposed=true;
    this.root.replaceChildren();
  }
}
