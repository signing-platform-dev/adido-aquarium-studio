import "./styles.css";
import "./architecture/architecture.css";
import "./journey/journey.css";
import { inspirationFromSearch, designFromInspiration } from "./journey/flow";
import { ARCHITECTURE_FAMILIES, chooseArchitecture } from "./architecture/families";
import type { CanopyStyle } from "./state/design";
import { catalog, assetById, type AssetCategory, type AssetId } from "./catalog";
import { AquariumScene } from "./scene/AquariumScene";
import { DeviceReviewSession } from "./scene/deviceReview";
import {AcceptanceReview,ACCEPTANCE_STEPS,type AcceptanceVerdict} from "./scene/deviceAcceptance";
import {MobileTierComparison} from "./scene/mobileTierComparison";
import { initialRenderQuality } from "./scene/quality";
import { DESIGN_PRESETS, applyPreset, createBrief, placementOffsetsCm, offsetsToNormalised, reviewDesign, snapPosition } from "./configurator/logic";
import { validateDesign, type AquariumOptions } from "./state/design";
import {canAddPlacement,MAX_PLACEMENTS} from "./state/limits";
import {makeManufacturerReviewPack} from "./commerce/manufacturerHandoff";
import {buildManufacturerWorksheet} from "./configurator/manufacturerWorksheetV28";
import {GALLERY_STORAGE_KEY} from "./state/localData";
import { DEFAULT_DESIGN, DesignHistory, cloneDesign, externalVolumeLitres, loadDesign, makePlacement, saveDesign, STORAGE_KEY, type AquariumDesign } from "./state/design";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Missing #app mount");

app.innerHTML = `
<a class="skip-to-main" href="#mainStudio">Skip to main studio content</a>
<header class="site-bar">
  <a href="/" class="brand" aria-label="AQUAFORM home">AQUAFORM <small>DESIGN STUDIO · ADIDO GROUP</small></a>
  <nav aria-label="Studio navigation"><a href="/collection/">Explore designs</a><a href="#designWorkspace">3D Studio</a><a href="#commerceArea">Enquiry status</a><a href="/privacy/">Privacy</a><span class="studio-status">CONCEPT PREVIEW · SALES OFF</span></nav>
</header>
<main id="mainStudio" tabindex="-1">
  <nav class="journey-path" aria-label="Your aquarium design journey">
    <a href="/collection/#projects"><span>01</span>Discover</a>
    <a href="#architectureChooser"><span>02</span>Choose style</a>
    <a href="#designWorkspace"><span>03</span>Customise</a>
    <button type="button" id="journeyRoom"><span>04</span>Preview in room</button>
    <a href="#commerceArea"><span>05</span>Enquire</a>
  </nav>
  <div class="intro">
    <div><span class="eyebrow">AQUAFORM / MANUFACTURING-FIRST 3D ATELIER</span>
    <h1>Shape a world.<br><em>Make it yours.</em></h1>
    <p>Begin with the shape of your aquarium — a compact cabinet, a statement piece, or an architectural media-wall concept. Then personalise its water and interior.</p></div>
    <span class="intro-meta">Visual V16 · Studio lighting, illustrated optical depth, intentional drag gestures and accessible zoom · Concept only</span>
  </div>
  <section id="inspirationHandoff" class="inspiration-handoff" hidden aria-labelledby="inspirationTitle">
    <div><span class="eyebrow">FROM THE COLLECTION · VISUAL CONCEPT</span>
      <h2 id="inspirationTitle">Create a similar design</h2>
      <p id="inspirationDescription">Review a starting style before changing your saved aquarium.</p>
    </div>
    <div class="inspiration-actions"><button class="primary" type="button" id="applyInspiration">Use this style</button>
      <button class="subtle" type="button" id="dismissInspiration">Keep my current design</button></div>
  </section>
  <div class="ai-entrance">
    <div><span class="eyebrow">New · AI-assisted room planning</span>
      <strong>See your design in your own space.</strong>
      <p>Upload a room photograph and run a genuine trained object detector. Explore object-aware placement suggestions before requesting a manufacturer review.</p></div>
    <button id="openRoomPlanner" class="primary" type="button">Try AI Room Planner</button>
  </div>
  <section id="architectureChooser" class="architecture-chooser" aria-label="Choose your aquarium architecture">
    <div class="architecture-title">
      <div><span class="eyebrow">01 / YOUR AQUARIUM'S ARCHITECTURE</span>
      <h2>Start with its place in the room.</h2>
      <p>Choose an architectural direction. Each template provides editable starting dimensions and a cabinet finish; your existing planted composition stays intact.</p></div>
      <strong class="architecture-label">FORMAT FIRST · DECORATE NEXT</strong>
    </div>
    <div class="architecture-grid" role="group" id="familyCards" aria-label="Aquarium form options"></div>
    <p class="architecture-warning">Visual design references only. An approved manufacturer must review cabinetry, glass, load-bearing support, ventilation, moisture and electrical safety.</p>
  </section>
  <div class="workspace" id="designWorkspace">
    <aside class="panel library" aria-label="3D design components">
      <div class="panel-title"><span class="eyebrow">02 / Aquascape components</span><h2>Choose your pieces.</h2>
        <p>Choose a component to add it to your aquarium. Then select it in the 3D view to reposition.</p></div>
      <div class="tabs" role="group" aria-label="Component categories">
        <button class="tab active" data-category="hardscape" aria-pressed="true">Hardscape</button>
        <button class="tab" data-category="plants" aria-pressed="false">Plants</button>
        <button class="tab" data-category="fish" aria-pressed="false">Fish</button>
      </div>
      <div id="assetList" class="asset-grid"></div>
      <div class="concept-presets"><span class="eyebrow">Start with a composition</span><div id="presetCards" class="preset-cards"></div></div>
      <div class="saved-concepts"><div class="saved-heading"><span class="eyebrow">Your saved concepts</span><button id="saveConcept" class="subtle" type="button">Save concept</button></div><div id="conceptGallery" class="saved-list"></div></div>
      <div class="library-notice">All models are design placeholders. Available materials and fish compatibility must be confirmed before purchase.</div>
    </aside>
    <section class="panel stage-panel" aria-label="Interactive 3D aquarium">
      <div class="stage-head">
        <strong>LIVE 3D AQUASCAPE</strong>
        <div class="view-actions">
          <button data-view="orbit">Perspective</button>
          <button data-view="front">Front</button>
          <button data-view="top" type="button">Top</button>
          <button data-camera-zoom="out" type="button" class="camera-zoom" aria-label="Zoom out from aquarium" title="Zoom out" aria-controls="stage">−</button>
          <button data-camera-zoom="in" type="button" class="camera-zoom" aria-label="Zoom into aquarium" title="Zoom in" aria-controls="stage">+</button>
          <button data-camera-zoom="reset" type="button" class="camera-reset" aria-label="Reset aquarium camera framing" aria-controls="stage">Reset view</button>
          <span class="quality-label" title="Balanced conserves mobile GPU and power. Immersive adds local reflections, relief and denser detail.">Render quality</span>
          <button data-quality="balanced" class="quality-button">Balanced</button>
          <button data-quality="high" class="quality-button">Immersive</button>
        </div>
      </div>
      <div class="stage" id="stage">
        <div class="fallback" id="fallback" hidden>
          <h2>3D preview unavailable</h2>
          <p>This browser may not support hardware-accelerated WebGL. You can still explore the current studio concept.</p>
          <a href="https://adido-aquarium-studio-demo.adidogroup.workers.dev/design-studio">Open current designer</a>
        </div>
      </div>
      <div class="metrics">
        <div><span>Dimensions</span><b id="dimensionText">100 × 45 × 50 cm</b></div>
        <div><span>External volume</span><b id="volumeText">225 litres</b></div>
        <div><span>Placed components</span><b id="countText">0 pieces</b></div>
      </div>
      <div class="render-diagnostics" aria-label="Local preview performance">
        <span id="renderDiagnostics">Measuring 3D responsiveness on this device…</span>
        <small>No analytics are sent. Frames per second and draw calls are only approximate, measured in this browser.</small>
        <button id="startDeviceCheck" class="device-check-button" type="button">Run a 15-second device check</button>
        <span id="deviceCheckResult" role="status" aria-live="polite">Test on your own phone for a representative reading; this demo does not collect results.</span>
        <p id="tierComparisonStatus" role="status" aria-live="polite">Run a Balanced and an Immersive check to compare FPS locally. Results stay on this device until the page closes.</p>
        <details class="device-acceptance">
          <summary>Check controls and rendering on your phone</summary>
          <p>Mark what you personally verified. A software preview cannot certify phone performance. Your answers stay in memory until you choose to copy or download them.</p>
          <div id="acceptanceSteps" class="device-acceptance-steps"></div>
          <div class="device-acceptance-actions">
            <button id="downloadDeviceReport" type="button">Download local QA report</button>
            <button id="copyDeviceReport" type="button">Copy report</button>
            <button id="resetDeviceReport" type="button">Reset</button>
          </div>
          <span id="acceptanceStatus" role="status" aria-live="polite">Nothing has been submitted or collected.</span>
        </details>
      </div>
      <div class="precision-bar"><label class="toggle"><input type="checkbox" id="showGrid"> Show 10 cm grid</label><label>Position snapping <select id="snapValue"><option value="0">Off</option><option value="2">2 cm</option><option value="5">5 cm</option><option value="10">10 cm</option></select></label></div>
      <div class="render-note" role="note">Balanced favours battery and older phones; Immersive adds local reflections and richer finishes. Actual speed varies by device. No new model downloads are triggered by this setting.</div>
      <div class="stage-help"><b>Explore:</b> drag empty space to orbit · pinch or scroll to zoom.<br><b>Position:</b> select a piece and drag across the substrate, or enter offsets below. Measurements are conceptual centres, not certified clearances.</div>
    </section>
    <aside class="panel inspector" aria-label="Aquarium settings">
      <div class="panel-title"><span class="eyebrow">03 / Fine tuning</span><h2>Make it personal.</h2>
      <p>Explore dimensions, lighting and design direction.</p></div>
      <section class="inspector-section"><h3>Proportions</h3>
        <label for="width">Length <output id="widthOut">100 cm</output></label><input id="width" type="range" min="60" max="200" step="10" value="100"><input type="number" id="widthExact" aria-label="Exact length in centimetres" min="60" max="200" step="1" class="exact-number" value="100">
        <label for="depth">Front-to-back depth <output id="depthOut">45 cm</output></label><input id="depth" type="range" min="30" max="80" step="5" value="45"><input type="number" id="depthExact" aria-label="Exact depth in centimetres" min="30" max="80" step="1" class="exact-number" value="45">
        <label for="height">Height <output id="heightOut">50 cm</output></label><input id="height" type="range" min="35" max="80" step="5" value="50"><input type="number" id="heightExact" aria-label="Exact height in centimetres" min="35" max="80" step="1" class="exact-number" value="50">
      </section>
      <section class="inspector-section"><h3>Atmosphere</h3>
        <div class="moods" role="group" aria-label="Aquarium lighting colour">
          <button class="mood active" data-mood="natural" aria-pressed="true">Natural</button>
          <button class="mood" data-mood="evening" aria-pressed="false">Evening</button>
          <button class="mood" data-mood="marine" aria-pressed="false">Marine blue</button>
        </div>
        <label for="light">Light intensity <output id="lightOut">70%</output></label>
        <input id="light" type="range" min="25" max="100" value="70">
      </section>
      <section class="inspector-section"><h3>Build preferences</h3><p class="inspector-note">Choose what you like. Availability, technical suitability and price require your manufacturer's approval.</p>
        <div class="option-fields">
        <label for="waterSystem">Water system</label><select id="waterSystem"><option value="undecided">Help me choose</option><option value="freshwater">Freshwater</option><option value="marine">Marine / saltwater</option></select>
        <label for="standType">Stand design</label><select id="standType"><option value="metal">Metal-frame stand</option><option value="cabinet">Storage cabinet</option></select>
        <label for="finish">Stand finish</label><select id="finish"><option value="black">Matte black</option><option value="oak">Light wood</option><option value="walnut">Dark walnut</option><option value="ivory">Soft ivory</option><option value="marble">Marble effect</option><option value="graphite">Graphite</option></select>
        <label for="canopyStyle">Top frame / canopy</label><select id="canopyStyle"><option value="open">Open rim</option><option value="slim">Slim edge</option><option value="hood">Full canopy</option></select>
        <label for="filtration">Filtration preference</label><select id="filtration"><option value="undecided">Ask the manufacturer</option><option value="internal">Internal filtration</option><option value="canister">External canister</option><option value="sump">Sump filtration</option></select>
        <label for="lighting">Lighting preference</label><select id="lighting"><option value="standard">Subtle white</option><option value="planted">Planted-tank lighting</option><option value="reef">Reef-inspired lighting</option></select>
        <label for="services">Services</label><select id="services"><option value="quote">Aquarium only</option><option value="delivery">Delivery requested</option><option value="installation">Delivery and installation</option></select>
        </div></section>
      <section class="inspector-section"><h3>Selected piece</h3>
        <p class="selected" id="selectedText">Select a piece in the aquarium</p>
        <div class="object-controls" id="objectControls" hidden>
          <label for="selectedX">Left / right offset (cm)</label><input id="selectedX" type="number" step="1" aria-label="Selected piece left or right offset in centimetres">
          <label for="selectedZ">Front / back offset (cm)</label><input id="selectedZ" type="number" step="1" aria-label="Selected piece front or back offset in centimetres">
          <label for="selectedScale">Visual scale</label><input id="selectedScale" type="range" min="25" max="300" step="5"><output id="scaleOut">100%</output>
          <label for="selectedRotation">Rotation (degrees)</label><input id="selectedRotation" type="range" min="-180" max="180" step="5"><output id="rotationOut">0°</output>
          <div class="nudge"><button class="subtle" id="nudgeLeft" aria-label="Nudge selected piece left">←</button><button class="subtle" id="nudgeBack" aria-label="Nudge piece backward">↑</button><button class="subtle" id="nudgeFront" aria-label="Nudge piece forward">↓</button><button class="subtle" id="nudgeRight" aria-label="Nudge piece right">→</button></div>
          <div class="two-buttons"><button class="subtle" id="centerPiece">Centre</button><button class="subtle" id="duplicatePiece">Duplicate</button></div>
        </div>
        <div class="two-buttons"><button class="subtle" id="rotatePiece" disabled>Rotate 15°</button><button class="subtle" id="removePiece" disabled>Remove</button></div>
        <div class="two-buttons"><button class="subtle" id="undo" disabled>Undo</button><button class="subtle" id="redo" disabled>Redo</button></div>
        <div class="advisor"><b>Design review</b><p id="advice">Manufacturer review required before a quotation.</p><ul id="reviewList" class="review-list"></ul></div>
        <details class="manufacturer-worksheet" id="worksheetPanel">
          <summary>Manufacturer checklist · concept only</summary>
          <p>The supplier must independently check every item. Customer choices are not approvals.</p>
          <p id="worksheetStatus" role="status" aria-live="polite"></p>
          <div id="worksheetItems" class="worksheet-items"></div>
          <button type="button" id="downloadWorksheet" class="subtle">Download local checklist (JSON)</button>
        </details>
      </section>
    </aside>
  </div>
  <section class="room-planner" id="roomPlannerArea" aria-label="AI assisted aquarium room placement" hidden></section>
  <div class="footer-actions">
    <div class="left-actions">
      <button class="subtle" id="preset">Try a starter layout</button>
      <button class="subtle" id="clear">Start again</button>
      <button class="subtle" id="capture">Capture image</button>
      <button class="subtle" id="shareDesign">Copy share link</button>
    </div>
    <div class="right-actions"><button class="subtle" id="save">Save on this device</button><button class="primary" id="briefButton">Prepare a design brief</button></div>
  </div>
  <p class="disclaimer">This Visual V16 studio is a design and experimental AI visualisation service. Enquiries are disabled until manufacturer and privacy approval. It cannot certify glass strength, fish welfare, availability, or final prices.</p>
</main>
<div class="modal-back" id="modalBack" hidden>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-title"><div><span class="eyebrow">Your personalised plan</span><h2 id="modalTitle">Your design, captured.</h2></div><button class="close" id="closeModal" aria-label="Close dialog">×</button></div>
    <p>The manufacturer must review all dimensions, materials and equipment before issuing a quotation. Your review pack is downloaded to this device only; no details are submitted automatically.</p>
    <textarea id="briefText" readonly aria-label="Design summary"></textarea>
    <div class="modal-actions"><button id="copyBrief" class="primary">Copy design brief</button><button id="exportJson" class="subtle">Export JSON</button><button id="downloadReviewPack" class="subtle">Download review pack (JSON, offline)</button><button id="shareBrief" class="subtle">Share via WhatsApp</button></div>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
`;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const history = new DesignHistory();
let design = loadDesign();
// A considered, plant-rich first impression; user-created drafts are never replaced.
let hasExistingDraft = false;
try { hasExistingDraft = window.localStorage.getItem(STORAGE_KEY) !== null; }
catch { /* browsing mode without localStorage */ }
if (window.location.hash.startsWith("#design=")) {
  try {
    const encoded = window.location.hash.slice(8);
    if (encoded.length > 8500) throw new Error("Share link too large");
    const shared = validateDesign(JSON.parse(decodeURIComponent(encoded)));
    if (shared && window.confirm("Load this shared aquarium? It will replace your current local draft. Cancel to keep your existing design.")) {
      design = shared;
      hasExistingDraft = true;
      saveDesign(shared);
    }
  } catch (error) { console.warn("Invalid design share link", error); }
}
if (!hasExistingDraft) {
  const initialScene: Array<[AssetId, number, number, number]> = [
    ["seiryu", -.80, -.44, 1.18],
    ["riverstone", -.46, .32, .76],
    ["driftwood", -.1, -.13, 1.26],
    ["anubias", -.61, -.68, 1.04],
    ["fern", .60, -.64, 1.08],
    ["grass", -.12, .64, 1.26],
    ["anubias", .79, .16, .72],
    ["goldfish", .47, .25, .93],
    ["bluefish", -.18, .15, .8]
  ];
  design.placements = initialScene.map(([asset, x, z, scale], i) => ({
    ...makePlacement(asset, `intro-${i}`, x, z), scale
  }));
  saveDesign(design);
}
let selected: string | null = null;
let assetCategory: AssetCategory = "hardscape";
let editor: AquariumScene | null = null;
const deviceReview = new DeviceReviewSession(6);
const acceptanceReview=new AcceptanceReview();
 const mobileComparison=new MobileTierComparison();
let pendingToast: ReturnType<typeof setTimeout> | undefined;
let idCounter = 0;

function toast(message: string): void {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(pendingToast);
  pendingToast = setTimeout(() => node.classList.remove("show"), 2600);
}
function download(content: BlobPart, name: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function renderLibrary(): void {
  $("assetList").innerHTML = catalog.filter(a => a.category === assetCategory).map(a =>
    `<button type="button" class="asset" data-asset="${a.id}" aria-label="Add ${a.name}"><span class="asset-icon" aria-hidden="true">${a.category === "plants" ? "❧" : a.category === "fish" ? "◁" : "◒"}</span><strong>${a.name}</strong><small>${a.description}</small></button>`
  ).join("");
  document.querySelectorAll<HTMLButtonElement>("[data-asset]").forEach(button => button.addEventListener("click", () => {
    if(!canAddPlacement(design.placements.length)){
      toast("This design is at the "+MAX_PLACEMENTS+"-piece limit. Remove a piece before adding another.");
      return;
    }
    mutate(d => {
      d.placements.push(makePlacement(button.dataset.asset as AssetId, `piece-${Date.now()}-${++idCounter}`, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.75));
      selected = d.placements[d.placements.length - 1].id;
    });
    toast("Piece added — drag it to the position you prefer");
  }));
}
function render(): void {
  for (const key of ["width", "depth", "height"] as const) {
    const prop = key === "width" ? "widthCm" : key === "depth" ? "depthCm" : "heightCm";
    $<HTMLInputElement>(key).value = String(design[prop]);
    $(key + "Out").textContent = `${design[prop]} cm`;
  }
  $<HTMLInputElement>("light").value = String(design.light);
  $("lightOut").textContent = `${design.light}%`;
  $("dimensionText").textContent = `${design.widthCm} × ${design.depthCm} × ${design.heightCm} cm`;
  $("volumeText").textContent = `${externalVolumeLitres(design)} litres`;
  $("countText").textContent = `${design.placements.length} ${design.placements.length === 1 ? "piece" : "pieces"}`;
  document.querySelectorAll<HTMLButtonElement>("[data-mood]").forEach(b => {
    b.classList.toggle("active", b.dataset.mood === design.mood);
    b.setAttribute("aria-pressed", String(b.dataset.mood === design.mood));
  });
  const p = design.placements.find(item => item.id === selected);
  $("selectedText").textContent = p ? assetById[p.assetId].name : "Select a piece in the aquarium";
  $<HTMLButtonElement>("rotatePiece").disabled = !p;
  $<HTMLButtonElement>("removePiece").disabled = !p;
  $<HTMLButtonElement>("undo").disabled = !history.canUndo;
  $<HTMLButtonElement>("redo").disabled = !history.canRedo;
  $("advice").textContent = design.placements.length > 35
    ? "This is a dense concept. Check swimming room, cleaning access, filtration and species compatibility before manufacturing."
    : "This is a visual concept. Glass thickness, structural support, water systems and animal welfare must be reviewed by a specialist.";
  editor?.markSelection(selected);
  renderConfigurator();
  renderArchitectureState();
  window.dispatchEvent(new CustomEvent("aquaform:designchange", {detail:cloneDesign(design)}));
}
function mutate(action: (state: AquariumDesign) => void): void {
  const priorSelected=selected;
  const candidate=cloneDesign(design);
  action(candidate);
  // All inputs, including imported-style choices and numeric controls, must
  // validate before they can change history, storage or the 3D renderer.
  const checked=validateDesign(candidate);
  if(!checked){
    selected=priorSelected;
    toast("That change is outside the permitted concept range; the saved design is unchanged.");
    render();
    return;
  }
  history.record(design);
  design=checked;
  editor?.setDesign(design);
  saveDesign(design);
  render();
}
function restore(next:AquariumDesign,persist=true):void{
  design=next;
  if(selected&&!design.placements.some(p=>p.id===selected))selected=null;
  editor?.setDesign(design);
  if(persist)saveDesign(design);
  render();
}
try {
  editor = new AquariumScene($("stage"), design, {
    onSelect: id => { selected = id; render(); },
    onMove: (id, x, z) => mutate(d => {
      const p = d.placements.find(p => p.id === id);
      if (p) { p.x = x; p.z = z; }
    }),
    onPerformance: reading => {
      const {fps,drawCalls,triangles,quality,renderScale}=reading;
      const label=document.getElementById("renderDiagnostics");
      if (label) label.textContent =
        `This device · ~${fps} rendered FPS · ${drawCalls} draw calls · ${triangles.toLocaleString()} triangles · ${quality==="high"?"Immersive":"Balanced"}${renderScale&&renderScale<1?" · adaptive resolution "+Math.round(renderScale*100)+"%":""}`;
      const result=deviceReview.push(reading);
      if(!result)return;
      const status=document.getElementById("deviceCheckResult");
      if(result.type==="progress"){
        if(status)status.textContent=`Sampling visible 3D frames ${result.sample} of ${result.total}; orbit and zoom the aquarium gently.`;
      }else {
        if(result.type==="complete"){
          acceptanceReview.saveFrameCheck(result);
          mobileComparison.add(result,JSON.stringify(design));
          $("tierComparisonStatus").textContent=mobileComparison.status();
        }
        const button=document.getElementById("startDeviceCheck") as HTMLButtonElement|null;
        if(button)button.disabled=false;
        if(status)status.textContent=result.type==="cancelled"?
          result.message:
          `Local result: median ${result.medianFps} FPS; lowest ${result.lowestFps} FPS; maximum ${result.peakDrawCalls} draw calls and ${result.peakTriangles.toLocaleString()} triangles (${result.quality==="high"?"Immersive":"Balanced"}). Not a certified phone benchmark.`;
      }
    }
  });
} catch (e) {
  console.error("Failed to initialize 3D scene", e);
  $("fallback").hidden = false;
  toast("3D is unavailable on this device or browser");
}
document.querySelectorAll<HTMLButtonElement>("[data-category]").forEach(b => b.addEventListener("click", () => {
  assetCategory = b.dataset.category as AssetCategory;
  document.querySelectorAll<HTMLButtonElement>("[data-category]").forEach(other => {
    other.classList.toggle("active", other === b);
    other.setAttribute("aria-pressed", String(other === b));
  });
  renderLibrary();
}));
type CameraView="front"|"top"|"orbit";
function markCameraView(view:CameraView):void{
  document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(button=>{
    const selected=button.dataset.view===view;
    button.setAttribute("aria-pressed",String(selected));
    button.classList.toggle("selected-view",selected);
  });
}
document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>{
  const view=b.dataset.view as CameraView;
  editor?.setCamera(view);
  markCameraView(view);
}));
document.querySelectorAll<HTMLButtonElement>("[data-camera-zoom]").forEach(button=>{
  button.addEventListener("click",()=>{
    if(!editor)return;
    if(button.dataset.cameraZoom==="reset"){
      editor.setCamera("orbit");
      markCameraView("orbit");
    }else editor.zoomBy(button.dataset.cameraZoom==="in"?.80:1.25);
  });
});
markCameraView("orbit");
const rendererHints={
  coarsePointer:window.matchMedia("(pointer: coarse)").matches,
  reducedMotion:window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  hardwareConcurrency:navigator.hardwareConcurrency,
  deviceMemory:(navigator as Navigator&{deviceMemory?:number}).deviceMemory
};
let graphicsQuality: "balanced" | "high" = initialRenderQuality(rendererHints);
function markGraphics(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-quality]").forEach(button => {
    const active = button.dataset.quality === graphicsQuality;
    button.classList.toggle("selected-quality", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
document.querySelectorAll<HTMLButtonElement>("[data-quality]").forEach(button => button.addEventListener("click", () => {
  graphicsQuality = button.dataset.quality === "high" ? "high" : "balanced";
  editor?.setQuality(graphicsQuality);
  if(deviceReview.active){
    deviceReview.cancel();
    const button=document.getElementById("startDeviceCheck") as HTMLButtonElement|null;
    if(button)button.disabled=false;
    const result=document.getElementById("deviceCheckResult");
    if(result)result.textContent="Quality changed; restart the check for comparable readings.";
  }
  markGraphics();
}));
markGraphics();
$<HTMLButtonElement>("startDeviceCheck").addEventListener("click",()=>{
  if(!editor)return;
  const button=$<HTMLButtonElement>("startDeviceCheck");
  deviceReview.start(graphicsQuality);
  button.disabled=true;
  $("deviceCheckResult").textContent="Measuring six local frame windows. Keep the page visible and move the 3D view gently.";
});
function setupDeviceAcceptance():void{
  const root=$("acceptanceSteps");
  const outcomes:[AcceptanceVerdict,string][]=[
    ["untested","Not tested"],["pass","Works"],["issue","Needs work"]
  ];
  for(const step of ACCEPTANCE_STEPS){
    const row=document.createElement("label");
    row.className="device-acceptance-row";
    const caption=document.createElement("span");
    caption.textContent=step.label;
    const select=document.createElement("select");
    select.setAttribute("aria-label",step.label);
    for(const [value,label] of outcomes){
      const option=document.createElement("option");
      option.value=value;option.textContent=label;select.append(option);
    }
    select.addEventListener("change",()=>{
      acceptanceReview.set(step.id,select.value as AcceptanceVerdict);
      $("acceptanceStatus").textContent="Recorded locally only; use Copy or Download to share your own results.";
    });
    row.append(caption,select);
    root.append(row);
  }
  $<HTMLButtonElement>("downloadDeviceReport").addEventListener("click",()=>{
    download(acceptanceReview.toText()+"\\n\\n"+mobileComparison.toText(),"aquaform-v13-device-acceptance.txt","text/plain;charset=utf-8");
    $("acceptanceStatus").textContent="Report downloaded locally. No data sent by the website.";
  });
  $<HTMLButtonElement>("copyDeviceReport").addEventListener("click",async()=>{
    try{
      await navigator.clipboard.writeText(acceptanceReview.toText()+"\\n\\n"+mobileComparison.toText());
      $("acceptanceStatus").textContent="Report copied. Share it only if you choose.";
    }catch{
      $("acceptanceStatus").textContent="Clipboard unavailable; choose Download instead.";
    }
  });
  $<HTMLButtonElement>("resetDeviceReport").addEventListener("click",()=>{
    acceptanceReview.reset();
    mobileComparison.reset();
    $("tierComparisonStatus").textContent=mobileComparison.status();
    root.querySelectorAll("select").forEach(select=>{select.value="untested";});
    $("acceptanceStatus").textContent="Local checklist cleared. No record was transmitted.";
  });
}
setupDeviceAcceptance();
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden||!deviceReview.active)return;
  deviceReview.cancel();
  $<HTMLButtonElement>("startDeviceCheck").disabled=false;
  $("deviceCheckResult").textContent="Device check paused because the page was hidden. Start again to measure.";
});
for (const [id, key] of [["width", "widthCm"], ["depth", "depthCm"], ["height", "heightCm"]] as const) {
  $<HTMLInputElement>(id).addEventListener("input", e => {
    const next = Number((e.target as HTMLInputElement).value);
    if (next === design[key]) return;
    mutate(d => { d[key] = next; });
  });
}
$<HTMLInputElement>("light").addEventListener("input", e => {
  const next = Number((e.target as HTMLInputElement).value);
  if (next !== design.light) mutate(d => { d.light = next; });
});
document.querySelectorAll<HTMLButtonElement>("[data-mood]").forEach(b => b.addEventListener("click", () => {
  if (design.mood === b.dataset.mood) return;
  mutate(d => { d.mood = b.dataset.mood as AquariumDesign["mood"]; });
}));
$<HTMLButtonElement>("rotatePiece").addEventListener("click", () => mutate(d => {
  const p = d.placements.find(p => p.id === selected);
  if (p) p.rotationY += Math.PI / 12;
}));
$<HTMLButtonElement>("removePiece").addEventListener("click", () => mutate(d => {
  d.placements = d.placements.filter(p => p.id !== selected);
  selected = null;
}));
$<HTMLButtonElement>("undo").addEventListener("click", () => {
  const previous = history.undo(design);
  if (previous) restore(previous);
});
$<HTMLButtonElement>("redo").addEventListener("click", () => {
  const next = history.redo(design);
  if (next) restore(next);
});
$<HTMLButtonElement>("preset").addEventListener("click", () => {
  if (design.placements.length && !confirm("Replace your current design with a starter arrangement?")) return;
  mutate(d => {
    const pieces: Array<[AssetId, number, number]> = [
      ["seiryu", -0.62, 0.20], ["driftwood", 0, -0.2], ["anubias", -0.48, -0.63],
      ["fern", 0.68, -0.48], ["grass", 0.12, 0.54], ["goldfish", 0.48, 0.23]
    ];
    d.placements = pieces.map(([asset, x, z], i) => makePlacement(asset, `starter-${Date.now()}-${i}`, x, z));
    selected = null;
  });
  toast("Starter composition added");
});
$<HTMLButtonElement>("clear").addEventListener("click", () => {
  if (design.placements.length && !confirm("Remove all pieces from this aquarium?")) return;
  mutate(d => { d.placements = []; selected = null; });
});
$<HTMLButtonElement>("save").addEventListener("click", () => toast(saveDesign(design) ? "Design saved on this device" : "Unable to save in this browser"));
$<HTMLButtonElement>("capture").addEventListener("click", () => {
  if (!editor) return toast("3D renderer is not available");
  try { const link = document.createElement("a"); link.download = "aquaform-preview.png"; link.href = editor.snapshotPng(); link.click(); }
  catch { toast("Unable to capture the current view"); }
});
const modal = $<HTMLDivElement>("modalBack");
let modalReturnFocus:HTMLElement|null=null;
function closeModal(): void {
  if(modal.hidden)return;
  modal.hidden=true;document.body.classList.remove("modal-open");
  modalReturnFocus?.focus();modalReturnFocus=null;
}
$<HTMLButtonElement>("briefButton").addEventListener("click", () => {
  modalReturnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  $<HTMLTextAreaElement>("briefText").value=createBrief(design);
  modal.hidden=false;
  document.body.classList.add("modal-open");
  $<HTMLButtonElement>("closeModal").focus();
});
$<HTMLButtonElement>("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.addEventListener("keydown",e=>{
  if(modal.hidden)return;
  if(e.key==="Escape"){e.preventDefault();closeModal();return;}
  if(e.key!=="Tab")return;
  const all=[...modal.querySelectorAll<HTMLElement>(
    'button:not([disabled]):not([hidden]),a[href],textarea:not([disabled])'
  )].filter(el=>el.getClientRects().length>0);
  if(!all.length)return;
  const first=all[0],last=all[all.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
$<HTMLButtonElement>("copyBrief").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($<HTMLTextAreaElement>("briefText").value); toast("Design brief copied"); }
  catch { $<HTMLTextAreaElement>("briefText").select(); toast("Select and copy your brief"); }
});
$<HTMLButtonElement>("exportJson").addEventListener("click", () => {
  download(JSON.stringify(design, null, 2), "aquaform-design-v3.json", "application/json");
});
$<HTMLButtonElement>("downloadReviewPack").addEventListener("click",()=>{
  try {
    const pack=makeManufacturerReviewPack(design);
    download(JSON.stringify(pack,null,2),
      "aquaform-manufacturer-review-concept-v1.json","application/json");
    toast("Review pack saved locally — nothing was sent to AQUAFORM.");
  } catch {
    toast("Please check your design before exporting a review pack.");
  }
});

type OptionId = Exclude<keyof AquariumOptions, "snapCm">;
const optionIds: OptionId[] = ["waterSystem","standType","finish","filtration","lighting","services"];
let showGrid = false;


function renderArchitectureState():void{
  const current=design.structure.family;
  document.querySelectorAll<HTMLButtonElement>("[data-family]").forEach(button=>{
    const active=button.dataset.family===current;
    button.classList.toggle("selected",active);
    button.setAttribute("aria-pressed",String(active));
  });
  const selected=ARCHITECTURE_FAMILIES.find(p=>p.id===current);
  const subtitle=$<HTMLElement>("currentArchitecture");
  subtitle.textContent=(selected?.label??"Architectural concept")+" · "+design.widthCm+" × "+design.depthCm+" × "+design.heightCm+" cm";
}
function initialiseArchitecture():void{
  const root=$<HTMLElement>("familyCards");
  root.replaceChildren();
  for(const family of ARCHITECTURE_FAMILIES){
    const button=document.createElement("button");button.type="button";
    button.className="architecture-card";
    button.dataset.family=family.id;
    const drawing=document.createElement("span");drawing.className="arch-picture arch-"+family.id;
    drawing.setAttribute("aria-hidden","true");
    const tank=document.createElement("span");tank.className="arch-tank";
    const cabinet=document.createElement("span");cabinet.className="arch-cabinet";
    drawing.append(tank,cabinet);
    const caption=document.createElement("span");caption.className="arch-copy";
    const name=document.createElement("strong");name.textContent=family.label;
    const description=document.createElement("small");description.textContent=family.detail;
    const dimensions=document.createElement("span");dimensions.className="arch-dimensions";
    dimensions.textContent=family.widthCm+" × "+family.depthCm+" × "+family.heightCm+" cm · inspiration proportions";
    caption.append(name,description,dimensions);button.append(drawing,caption);
    button.addEventListener("click",()=>{
      if(design.structure.family===family.id)return;
      if(!window.confirm("Switch to "+family.label+"? This updates the starting proportions, canopy and finish. Your saved 3D decorations and other preferences will be kept. You can undo this change."))return;
      mutate(d=>{
        const chosen=chooseArchitecture(d,family.id);
        d.structure=chosen.structure;d.widthCm=chosen.widthCm;d.depthCm=chosen.depthCm;d.heightCm=chosen.heightCm;
        d.options=chosen.options;
      });
      toast("Architectural format selected. Dimensions and finish remain editable.");
      document.querySelector<HTMLElement>(".stage-panel")?.scrollIntoView({behavior:"smooth",block:"center"});
    });
    root.append(button);
  }
  const live=document.createElement("p");live.id="currentArchitecture";live.className="architecture-current";
  live.setAttribute("aria-live","polite");root.insertAdjacentElement("afterend",live);
  renderArchitectureState();
}

function renderConfigurator(): void {
  for (const key of optionIds) {
    $<HTMLSelectElement>(key).value = design.options[key];
  }
  $<HTMLSelectElement>("snapValue").value = String(design.options.snapCm);
  $<HTMLSelectElement>("canopyStyle").value=design.structure.canopy;
  $<HTMLInputElement>("showGrid").checked = showGrid;
  for (const [key, id] of [["widthCm","widthExact"],["depthCm","depthExact"],["heightCm","heightExact"]] as const) {
    $<HTMLInputElement>(id).value = String(design[key]);
  }
  const selectedItem=design.placements.find(x=>x.id===selected);
  $<HTMLDivElement>("objectControls").hidden = !selectedItem;
  if (selectedItem) {
    const location=placementOffsetsCm(selectedItem,design);
    $<HTMLInputElement>("selectedX").value = String(location.xCm);
    $<HTMLInputElement>("selectedZ").value = String(location.zCm);
    $<HTMLInputElement>("selectedX").min=String(-design.widthCm*.4);
    $<HTMLInputElement>("selectedX").max=String(design.widthCm*.4);
    $<HTMLInputElement>("selectedZ").min=String(-design.depthCm*.35);
    $<HTMLInputElement>("selectedZ").max=String(design.depthCm*.35);
    $<HTMLInputElement>("selectedScale").value=String(Math.round(selectedItem.scale*100));
    $("scaleOut").textContent=Math.round(selectedItem.scale*100)+"%";
    const degrees=((Math.round(selectedItem.rotationY*180/Math.PI)+180)%360+360)%360-180;
    $<HTMLInputElement>("selectedRotation").value=String(degrees);
    $("rotationOut").textContent=degrees+"°";
  }
  const checks=reviewDesign(design);
  const worksheet=buildManufacturerWorksheet(design);
  const worksheetItems=$("worksheetItems");
  worksheetItems.replaceChildren();
  const pendingChoices=worksheet.rows.filter(row=>row.status==="decision-needed").length;
  $("worksheetStatus").textContent=pendingChoices?
    pendingChoices+" choices await your preference. Every item also needs supplier assessment.":
    "Preferences recorded. All 8 items still need independent supplier assessment.";
  for(const row of worksheet.rows){
    const item=document.createElement("article");item.className="worksheet-row";
    const title=document.createElement("strong");title.textContent=row.subject;
    const flag=document.createElement("span");flag.className="worksheet-status";
    flag.textContent=row.status==="decision-needed"?"Your decision needed":
      row.status==="selected-for-review"?"Preference entered":"Technical review required";
    const preference=document.createElement("p");preference.textContent=row.customerPreference;
    const question=document.createElement("small");question.textContent=row.manufacturerQuestion;
    item.append(title,flag,preference,question);worksheetItems.append(item);
  }
  const warnings=checks.filter(x=>x.level==="attention");
  $("advice").textContent=warnings.length
    ? warnings.length+" item(s) need special manufacturer review."
    : "Design concept only. Manufacturer confirmation remains required.";
  const list=$("reviewList");
  list.replaceChildren();
  for (const item of checks) {
    const li=document.createElement("li");
    li.className="review-"+item.level;
    const b=document.createElement("strong");
    b.textContent=item.heading;
    const p=document.createElement("p");
    p.textContent=item.detail;
    li.append(b,p);
    list.append(li);
  }
}

function editSelected(action:(item: AquariumDesign["placements"][number], d:AquariumDesign)=>void):void {
  if (!selected) return;
  if (!design.placements.some(p=>p.id===selected)) return;
  mutate(d=>{
    const p=d.placements.find(x=>x.id===selected);
    if (p) action(p,d);
  });
}

function copyShareUrl():string|null {
  const encoded=encodeURIComponent(JSON.stringify(design));
  if(encoded.length>8500) return null;
  return window.location.origin+window.location.pathname+"#design="+encoded;
}

function renderPresets():void{
  const root=$("presetCards");
  root.replaceChildren();
  for(const preset of DESIGN_PRESETS){
    const button=document.createElement("button");
    button.type="button";button.className="preset-card";
    const title=document.createElement("strong");
    title.textContent=preset.title;
    const info=document.createElement("span");
    info.textContent=preset.subtitle;
    button.append(title,info);
    button.addEventListener("click",()=>{
      if (design.placements.length && !confirm("Replace the current composition with "+preset.title+"? Save your concept first if you want to keep it.")) return;
      mutate(d=>{
        const chosen=applyPreset(d,preset.id,"preset-"+Date.now());
        d.placements=chosen.placements;
        d.options=chosen.options;
        d.mood=chosen.mood;
        selected=null;
      });
      toast(preset.title+" composition loaded");
    });
    root.append(button);
  }
}

type SavedConcept={id:string;name:string;updated:string;design:AquariumDesign};
const galleryKey=GALLERY_STORAGE_KEY;
function readGallery():SavedConcept[]{
  try {
    const incoming:unknown=JSON.parse(window.localStorage.getItem(galleryKey)||"[]");
    if(!Array.isArray(incoming))return [];
    return incoming.slice(0,8).flatMap((c):SavedConcept[]=>{
      if(!c||typeof c!=="object")return [];
      const r=c as Record<string,unknown>;
      const d=validateDesign(r.design);
      if(!d||typeof r.name!=="string"||typeof r.id!=="string"||typeof r.updated!=="string")return [];
      return [{id:r.id,name:r.name.slice(0,60),updated:r.updated,design:d}];
    });
  }catch{return []}
}
function writeGallery(list:SavedConcept[]):boolean{
  try {localStorage.setItem(galleryKey,JSON.stringify(list.slice(0,8)));return true}
  catch{return false}
}
function renderGallery():void{
  const root=$("conceptGallery");
  root.replaceChildren();
  const items=readGallery();
  if(!items.length){
    const small=document.createElement("p");small.textContent="No saved concepts yet. Keep up to eight ideas on this device.";root.append(small);return;
  }
  for(const c of items){
    const div=document.createElement("div");div.className="saved-item";
    const label=document.createElement("span");
    label.textContent=c.name;
    const row=document.createElement("div");
    const open=document.createElement("button");open.className="subtle";open.type="button";open.textContent="Open";
    open.addEventListener("click",()=>{
      if(!confirm("Open "+c.name+"? It will replace your current draft."))return;
      history.record(design);selected=null;restore(cloneDesign(c.design));toast("Concept restored");
    });
    const remove=document.createElement("button");remove.className="icon-button";remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Delete "+c.name);
    remove.addEventListener("click",()=>{if(!confirm("Delete this saved concept?"))return;writeGallery(readGallery().filter(x=>x.id!==c.id));renderGallery()});
    row.append(open,remove);div.append(label,row);root.append(div);
  }
}
function stage3Setup():void{
  initialiseArchitecture();
  renderPresets();
  renderGallery();
  for(const key of optionIds){
    $<HTMLSelectElement>(key).addEventListener("change",e=>{
      const value=(e.target as HTMLSelectElement).value;
      mutate(d=>{(d.options as unknown as Record<string,string>)[key]=value});
    });
  }
  $("canopyStyle").addEventListener("change",e=>{
    const style=(e.target as HTMLSelectElement).value as CanopyStyle;
    if(!["open","slim","hood"].includes(style))return;
    mutate(d=>{d.structure.canopy=style});
  });
  $("snapValue").addEventListener("change",e=>{
    const val=Number((e.target as HTMLSelectElement).value);
    if(![0,2,5,10].includes(val)) return;
    mutate(d=>{d.options.snapCm=val as AquariumOptions["snapCm"]});
  });
  $<HTMLInputElement>("showGrid").addEventListener("change",e=>{
    showGrid=(e.target as HTMLInputElement).checked;
    editor?.setGridVisible(showGrid);
  });
  for (const [key,id,min,max] of [
    ["widthCm","widthExact",60,200],["depthCm","depthExact",30,80],["heightCm","heightExact",35,80]
  ] as const){
    $<HTMLInputElement>(id).addEventListener("change",e=>{
      const val=Number((e.target as HTMLInputElement).value);
      if(!Number.isFinite(val)||val<min||val>max){toast("Enter a dimension between "+min+" and "+max+" cm");render();return}
      if(val!==design[key])mutate(d=>{d[key]=val});
    });
  }
  for(const id of ["selectedX","selectedZ"] as const){
    $<HTMLInputElement>(id).addEventListener("change",e=>{
      const input=Number((e.target as HTMLInputElement).value);
      if(!Number.isFinite(input)){render();return}
      editSelected((p,d)=>{
        const prior=placementOffsetsCm(p,d);
        const coordinates=offsetsToNormalised(id==="selectedX"?input:prior.xCm,id==="selectedZ"?input:prior.zCm,d);
        const position=snapPosition(coordinates.x,coordinates.z,d);
        p.x=position.x;p.z=position.z;
      });
    });
  }
  $<HTMLInputElement>("selectedScale").addEventListener("input",e=>{
    const value=Math.min(300,Math.max(25,Number((e.target as HTMLInputElement).value)));
    editSelected(p=>{p.scale=value/100});
  });
  $<HTMLInputElement>("selectedRotation").addEventListener("input",e=>{
    const value=Math.min(180,Math.max(-180,Number((e.target as HTMLInputElement).value)));
    editSelected(p=>{p.rotationY=value*Math.PI/180});
  });
  for(const [id,dx,dz] of [
    ["nudgeLeft",-1,0],["nudgeRight",1,0],["nudgeBack",0,-1],["nudgeFront",0,1]
  ] as const){
    $(id).addEventListener("click",()=>{
      editSelected((p,d)=>{
        const old=placementOffsetsCm(p,d);
        const step=d.options.snapCm||2;
        const coords=offsetsToNormalised(old.xCm+dx*step,old.zCm+dz*step,d);
        const moved=snapPosition(coords.x,coords.z,d);
        p.x=moved.x;p.z=moved.z;
      });
    });
  }
  $("centerPiece").addEventListener("click",()=>editSelected(p=>{p.x=0;p.z=0}));
  $("duplicatePiece").addEventListener("click",()=>{
    if(!selected)return;
    mutate(d=>{
      const p=d.placements.find(x=>x.id===selected);
      if(!p||!canAddPlacement(d.placements.length))return;
      const newPlace={...p,id:"duplicate-"+Date.now()+"-"+(++idCounter),x:Math.min(1,p.x+.12),z:Math.min(1,p.z+.12)};
      d.placements.push(newPlace);
      selected=newPlace.id;
    });
  });
  $("saveConcept").addEventListener("click",()=>{
    const now=new Date();
    const list=readGallery();
    const concept:SavedConcept={
      id:"saved-"+Date.now(),name:"Concept "+(list.length+1)+" · "+design.widthCm+" cm",updated:now.toISOString(),design:cloneDesign(design)
    };
    if(writeGallery([concept,...list].slice(0,8))){renderGallery();toast("Concept saved on this device")}
    else toast("Cannot save gallery on this browser");
  });
  $("shareDesign").addEventListener("click",async()=>{
    const link=copyShareUrl();
    if(!link){toast("Design too large for a link. Export JSON instead.");return}
    try {await navigator.clipboard.writeText(link);toast("Private design link copied")}
    catch {window.prompt("Copy your private design link:",link)}
  });
  $("downloadWorksheet").addEventListener("click",()=>{
    try{
      download(JSON.stringify(buildManufacturerWorksheet(design),null,2),
        "aquaform-manufacturer-checklist.json","application/json");
      toast("Supplier checklist saved on this device; no approval is implied.");
    }catch{
      toast("Review checklist could not be exported. Check the design.");
    }
  });
  $("shareBrief").addEventListener("click",()=>{
    const message=$<HTMLTextAreaElement>("briefText").value;
    if(!message.trim())return;
    // This is an explicit third-party transfer of the current brief; never
    // send it merely because a customer generated a local quotation draft.
    if(!window.confirm("Open WhatsApp with this design brief? Its text will appear in a WhatsApp sharing URL. Only continue if you choose to share it."))return;
    window.open("https://api.whatsapp.com/send?text="+encodeURIComponent(message),
      "_blank","noopener,noreferrer");
  });
}

let roomPlanner: import("./ai/RoomPlanner").RoomPlanner | null = null;
$<HTMLButtonElement>("openRoomPlanner").addEventListener("click",async()=>{
  const mount=$<HTMLElement>("roomPlannerArea");
  mount.hidden=false;
  mount.scrollIntoView({behavior:"smooth",block:"start"});
  if(roomPlanner)return;
  const button=$<HTMLButtonElement>("openRoomPlanner");
  button.disabled=true;
  button.textContent="Opening room planner…";
  try{
    const {RoomPlanner}=await import("./ai/RoomPlanner");
    roomPlanner=new RoomPlanner(mount,{
      captureDesign:()=>{try{return editor?.snapshotPng()??null}catch{return null}},
      aspectRatio:()=>design.widthCm/design.heightCm
    });
    button.textContent="Open AI Room Planner";
  }catch(error){
    console.error("Room planner failed to load",error);
    mount.textContent="Could not open the AI planner on this device. The 3D aquarium editor is still available.";
    button.textContent="Retry AI Room Planner";
  }finally{button.disabled=false}
});
window.addEventListener("pagehide", () => {roomPlanner?.dispose();editor?.dispose()}, { once: true });
stage3Setup(); renderLibrary(); render();

const pendingInspiration=inspirationFromSearch(window.location.search);
if(pendingInspiration){
  const panel=$<HTMLElement>("inspirationHandoff");
  panel.hidden=false;
  $<HTMLElement>("inspirationTitle").textContent="Inspired by "+pendingInspiration.title;
  $<HTMLElement>("inspirationDescription").textContent=
    "Choose the "+pendingInspiration.family+" starting format and "+pendingInspiration.finish+
    " finish. No customer photo will be copied. Existing plants, fish, equipment choices and history are preserved. "+
    pendingInspiration.note;
  const cleanInspirationUrl=()=>{
    const url=new URL(window.location.href);
    url.searchParams.delete("inspiration");
    // Keep the navigation anchor, but never carry a stale template ID into a share link.
    window.history.replaceState(null,"",url.pathname+url.search+url.hash);
  };
  $<HTMLButtonElement>("applyInspiration").addEventListener("click",()=>{
    const next=designFromInspiration(design,pendingInspiration.id);
    if(!next)return;
    mutate(d=>{
      d.structure=next.structure;
      d.widthCm=next.widthCm;d.depthCm=next.depthCm;d.heightCm=next.heightCm;
      d.options=next.options;
    });
    panel.hidden=true;cleanInspirationUrl();
    toast("Inspired starting style applied. Your existing aquascape is intact.");
    document.getElementById("architectureChooser")?.scrollIntoView({behavior:"smooth",block:"start"});
  });
  $<HTMLButtonElement>("dismissInspiration").addEventListener("click",()=>{
    panel.hidden=true;cleanInspirationUrl();
    toast("Your saved aquarium has not changed.");
  });
  panel.scrollIntoView({behavior:"smooth",block:"nearest"});
}
$<HTMLButtonElement>("journeyRoom").addEventListener("click",()=>{
  $<HTMLButtonElement>("openRoomPlanner").click();
});
if(!pendingInspiration&&window.location.hash==="#roomPlannerArea"){
  // Route navigation is an explicit request to open the local planner UI.
  // The ML models still require separate user action and depth download consent.
  $<HTMLButtonElement>("openRoomPlanner").click();
}
// Respect explicit deletion from another tab on the same site origin.
window.addEventListener("storage",event=>{
  if(event.storageArea!==window.localStorage||event.newValue!==null)return;
  if(event.key===STORAGE_KEY){
    history.clear();selected=null;
    restore(cloneDesign(DEFAULT_DESIGN),false);
    toast("Saved AQUAFORM draft was deleted in another tab. The unsent preview reset.");
  }
  if(event.key===GALLERY_STORAGE_KEY)renderGallery();
});
// Cross-module initial sync also covers browsers that disallow localStorage.
// Both module entrypoints attach listeners before DOMContentLoaded is dispatched.
document.addEventListener("DOMContentLoaded",()=>{
  window.dispatchEvent(new CustomEvent("aquaform:designchange",{detail:cloneDesign(design)}));
},{once:true});
