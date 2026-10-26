import "./styles.css";
import { catalog, assetById, type AssetCategory, type AssetId } from "./catalog";
import { AquariumScene } from "./scene/AquariumScene";
import { DESIGN_PRESETS, applyPreset, createBrief, placementOffsetsCm, offsetsToNormalised, reviewDesign, snapPosition } from "./configurator/logic";
import { validateDesign, type AquariumOptions } from "./state/design";
import { DEFAULT_DESIGN, DesignHistory, cloneDesign, externalVolumeLitres, loadDesign, makePlacement, saveDesign, STORAGE_KEY, type AquariumDesign } from "./state/design";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Missing #app mount");

app.innerHTML = `
<header class="site-bar">
  <a href="https://adido-aquarium-studio-demo.adidogroup.workers.dev/" class="brand" aria-label="AQUAFORM home">AQUAFORM <small>DESIGN STUDIO · ADIDO GROUP</small></a>
  <nav aria-label="Studio navigation"><a href="https://adido-aquarium-studio-demo.adidogroup.workers.dev/aquariums">Collection</a><span class="studio-status">STAGE 3 / PRO DESIGN TOOLS</span></nav>
</header>
<main>
  <div class="intro">
    <div><span class="eyebrow">The next generation of aquarium design</span>
    <h1>Shape a world.<br><em>Make it yours.</em></h1>
    <p>Design in three dimensions. Explore the light on the glass, fine water movement, aquatic plants and natural materials while making the aquarium your own.</p></div>
    <span class="intro-meta">Stage 3 professional configurator · All materials and equipment choices remain conceptual until manufacturer approval</span>
  </div>
  <div class="workspace">
    <aside class="panel library" aria-label="3D design components">
      <div class="panel-title"><span class="eyebrow">01 / Your materials</span><h2>Choose your pieces.</h2>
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
          <button data-view="top">Top</button>
          <span class="quality-label">Quality</span>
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
      <div class="precision-bar"><label class="toggle"><input type="checkbox" id="showGrid"> Show 10 cm grid</label><label>Position snapping <select id="snapValue"><option value="0">Off</option><option value="2">2 cm</option><option value="5">5 cm</option><option value="10">10 cm</option></select></label></div>
      <div class="stage-help"><b>Explore:</b> drag empty space to orbit · pinch or scroll to zoom.<br><b>Position:</b> select a piece and drag across the substrate, or enter offsets below. Measurements are conceptual centres, not certified clearances.</div>
    </section>
    <aside class="panel inspector" aria-label="Aquarium settings">
      <div class="panel-title"><span class="eyebrow">02 / Fine tuning</span><h2>Make it personal.</h2>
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
        <label for="finish">Stand finish</label><select id="finish"><option value="black">Matte black</option><option value="oak">Light wood</option><option value="walnut">Dark walnut</option></select>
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
      </section>
    </aside>
  </div>
  <div class="footer-actions">
    <div class="left-actions">
      <button class="subtle" id="preset">Try a starter layout</button>
      <button class="subtle" id="clear">Start again</button>
      <button class="subtle" id="capture">Capture image</button>
      <button class="subtle" id="shareDesign">Copy share link</button>
    </div>
    <div class="right-actions"><button class="subtle" id="save">Save on this device</button><button class="primary" id="briefButton">Prepare a design brief</button></div>
  </div>
  <p class="disclaimer">This design studio is an experimental Stage 3 professional configurator and cannot be used to certify glass strength, fish welfare, manufacturing availability or final prices.</p>
</main>
<div class="modal-back" id="modalBack" hidden>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-title"><div><span class="eyebrow">Your personalised plan</span><h2 id="modalTitle">Your design, captured.</h2></div><button class="close" id="closeModal" aria-label="Close dialog">×</button></div>
    <p>The manufacturer must review all dimensions, materials and equipment before issuing a quotation.</p>
    <textarea id="briefText" readonly aria-label="Design summary"></textarea>
    <div class="modal-actions"><button id="copyBrief" class="primary">Copy design brief</button><button id="exportJson" class="subtle">Export JSON</button><button id="shareBrief" class="subtle">Share via WhatsApp</button></div>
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
}
function mutate(action: (state: AquariumDesign) => void): void {
  history.record(design);
  const next = cloneDesign(design);
  action(next);
  design = next;
  editor?.setDesign(design);
  saveDesign(design);
  render();
}
function restore(next: AquariumDesign): void {
  design = next;
  if (selected && !design.placements.some(p => p.id === selected)) selected = null;
  editor?.setDesign(design);
  saveDesign(design);
  render();
}
try {
  editor = new AquariumScene($("stage"), design, {
    onSelect: id => { selected = id; render(); },
    onMove: (id, x, z) => mutate(d => {
      const p = d.placements.find(p => p.id === id);
      if (p) { p.x = x; p.z = z; }
    })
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
document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b => b.addEventListener("click", () => {
  editor?.setCamera(b.dataset.view as "front" | "top" | "orbit");
}));
const slowByDefault = window.matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 4) <= 4;
let graphicsQuality: "balanced" | "high" = slowByDefault ? "balanced" : "high";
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
  markGraphics();
}));
markGraphics();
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
  if (p) p.rotationY += Math.PI / 4;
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
function closeModal(): void { modal.hidden = true; document.body.classList.remove("modal-open"); }
$<HTMLButtonElement>("briefButton").addEventListener("click", () => {
  const counts = new Map<string, number>();
  for (const p of design.placements) { const name = assetById[p.assetId].name; counts.set(name, (counts.get(name) ?? 0) + 1); }
  $<HTMLTextAreaElement>("briefText").value = [
    "AQUAFORM — CUSTOMER DESIGN CONCEPT", "",
    `Dimensions: ${design.widthCm} × ${design.depthCm} × ${design.heightCm} cm`,
    `Approximate exterior volume: ${externalVolumeLitres(design)} litres`,
    `Visual atmosphere: ${design.mood}`, `Light setting: ${design.light}%`,
    "", "Selected components:", ...[...counts].map(([name, count]) => `${count} × ${name}`),
    "", "FOR MANUFACTURER REVIEW — concept only, not a confirmed price or an engineering plan."
  ].join("\n");
  modal.hidden = false;
  document.body.classList.add("modal-open");
  $<HTMLButtonElement>("closeModal").focus();
});
$<HTMLButtonElement>("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
$<HTMLButtonElement>("copyBrief").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($<HTMLTextAreaElement>("briefText").value); toast("Design brief copied"); }
  catch { $<HTMLTextAreaElement>("briefText").select(); toast("Select and copy your brief"); }
});
$<HTMLButtonElement>("exportJson").addEventListener("click", () => {
  download(JSON.stringify(design, null, 2), "aquaform-design-v1.json", "application/json");
});
window.addEventListener("pagehide", () => editor?.dispose(), { once: true });
renderLibrary(); render();
