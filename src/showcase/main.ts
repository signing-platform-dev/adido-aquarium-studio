import "./styles.css";
import { inspirationHref } from "../journey/flow";
import {studies,categories,reviewPhotoUrl,type Study,type Kind} from "./projects";
import {browseStudies,directions,describeComparison,CompareSelection,
 type CollectionSort,type Direction} from "./experienceV27";
import {CURRENT_MANUFACTURER_CATALOG,PUBLIC_MANUFACTURER_SPEC_SHA256} from "./manufacturerSpecifications";
const app=document.querySelector<HTMLElement>("#showcase");if(!app)throw Error("No showcase mount");
const privateReview=import.meta.env.DEV && import.meta.env.VITE_PRIVATE_MEDIA_REVIEW==="1";
app.innerHTML=`
<a href="#collectionMain" class="skip-to-content">Skip to collection content</a>
<header class="nav"><a href="/" class="brand">AQUAFORM <small>DESIGN STUDIO · ADIDO GROUP</small></a><nav><a href="#projects">The collection</a><a href="/privacy/">Privacy</a><a class="button line" href="/#designWorkspace">3D Studio ↗</a></nav></header>
<main id="collectionMain" tabindex="-1"><section class="hero"><div class="intro"><span class="eyebrow">AQUAFORM / PRIVATE DESIGN REFERENCE ATELIER</span><h1>Water, designed<br><em>for living.</em></h1>
<p>Imagine aquariums as part of your room: sculptural cabinetry, architectural installations, intimate corners and tranquil interiors.</p>
<div class="actions"><a class="button primary" href="#projects">Explore inspirations</a><a href="/">Open the 3D designer ↗</a></div>
<small>Original photographs are private. The illustrations here are conceptual; product specifications and project attributions are not yet certified.</small></div>
<div class="hero-visual" aria-label="Abstract illustrated aquarium furniture concept"><div class="wall"></div><div class="tv"></div>
<div class="tank"><div class="plant one"></div><div class="plant two"></div><div class="rock"></div><div class="waterline"></div></div>
<div class="cabinet"><i></i><i></i><i></i></div><span>Concept illustration · not a photograph of completed work</span></div></section>
<section class="path"><div><b>01</b><strong>Explore the form</strong><span>See potential cabinet and integration styles.</span></div>
<div><b>02</b><strong>Design in 3D</strong><span>Change dimensions, furnishings and aquatic decoration.</span></div>
<div><b>03</b><strong>Request expert review</strong><span>Manufacturer approval is required before a quotation.</span></div></section>

<section class="direction-guide" aria-labelledby="directionHeading">
 <div class="direction-intro"><span class="eyebrow">FIND YOUR DESIGN DIRECTION / 02</span>
  <h2 id="directionHeading">Begin with a feeling.<br><em>Shape the space later.</em></h2>
  <p>Three architectural directions to explore. They are conceptual starting points, not stocked models, measured installation recommendations or product offers.</p></div>
 <div class="direction-options" id="directionOptions" role="group" aria-label="Choose a design direction"></div>
</section>
<section id="projects" class="projects"><div class="section-head"><div><span class="eyebrow">CURATED REFERENCES / 01</span><h2>Composed for real spaces.</h2>
<p>Explore curated design directions. Original project photographs remain withheld pending rights and attribution; the cards below are original illustrations, not claims of completed installations.</p></div>
<a class="button line light" href="/">Design your aquarium ↗</a></div>
<div class="tools"><div class="filters" id="filters" aria-label="Filter design references"></div>
<label class="search"><span class="sr">Search design directions</span><input id="search" type="search" placeholder="Search concepts…" maxlength="90"></label>
<label class="collection-sort">Order <select id="order" aria-label="Sort design concepts">
<option value="curated">Curated</option><option value="name-asc">Name A–Z</option>
<option value="name-desc">Name Z–A</option></select></label></div>
<p id="count" class="count" role="status" aria-live="polite"></p>
<div id="cards" class="cards"></div>
<section id="compareTray" class="compare-tray" aria-labelledby="compareHeading" hidden>
 <div class="compare-topline"><div><span class="eyebrow">SIDE BY SIDE / CONCEPTS ONLY</span>
 <h3 id="compareHeading" tabindex="-1">Compare your design directions.</h3></div>
 <button type="button" id="clearCompare" class="clear-compare">Clear selection</button></div>
 <p id="compareStatus" role="status" aria-live="polite"></p>
 <div id="compareCards" class="compare-cards"></div>
 <p class="compare-caveat">Not product specifications, installation approval, manufacturer availability, confirmed materials or a quotation.</p>
</section>
<div class="collection-transparency"><strong>Publication status</strong>
 <p>All 12 supplied reference photographs and 2 review videos remain private. There are no manufacturer-confirmed catalogue products or published technical specifications at this stage. You can still explore and save independent 3D concepts.</p></div>
</section>
<section class="closing"><span class="eyebrow">THE ART OF AN AQUATIC INTERIOR</span><h2>More than an aquarium.<br><em>A part of your home.</em></h2>
<p>We're building a manufacturing-first 3D experience for cabinetry, glass and aquatic environments. All configurations remain conceptual until a specialist approves them.</p><a class="button primary" href="/">Start creating ↗</a></section>
</main><footer>© AQUAFORM · ADIDO GROUP <span>Development preview · no products, prices or completed-project attribution implied · <a href="/privacy/">Privacy and your data choices</a></span></footer>
<div class="overlay" id="overlay" hidden><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
<button type="button" class="close" id="close" aria-label="Close details">×</button>
<div id="detailMedia"></div><div class="dialog-copy"><span class="eyebrow" id="dialogKind"></span><h2 id="dialogTitle"></h2>
<p id="dialogText"></p><p class="notice">Private design reference only. Publication rights, customer consent and project attribution remain unverified.</p>
<div class="arrows"><button id="previous" type="button">Previous image</button><span id="photoCounter"></span><button id="next" type="button">Next image</button></div>
<a href="/#architectureChooser" id="styleDesignerLink" class="button primary">Use this style as a 3D starting point ↗</a>
<p class="handoff-warning">Illustrative inspiration only. No photographs or unverified manufacturer claims are transferred.</p></div></section></div>`;
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let kind:Kind|"all"="all",q="",sort:CollectionSort="curated",selected:Study|null=null,photo=0,trigger:HTMLElement|null=null;
const comparison=new CompareSelection();
const kindLabel=(k:Kind)=>k==="integrated"?"Integrated interior":k==="statement"?"Statement aquarium":"Compact installation";
function media(p:Study,index=0):HTMLElement{
 const ref=p.photos[index],src=reviewPhotoUrl(ref.id,privateReview);
 if(src){const figure=document.createElement("figure");figure.className="photo";const img=document.createElement("img");
  img.src=src;img.alt=ref.alt;img.loading="lazy";img.addEventListener("error",()=>figure.replaceWith(illustration()),{once:true});
  const caption=document.createElement("figcaption");caption.textContent="PRIVATE REVIEW · NOT FOR PUBLICATION";
  figure.append(img,caption);return figure;}
 return illustration();
}
function illustration():HTMLElement{
 const div=document.createElement("div");div.className="placeholder";
 div.setAttribute("role","img");
 div.setAttribute("aria-label","Illustrated aquarium concept. Original private photograph withheld pending permission.");div.innerHTML='<div class="mini-tank"></div><div class="mini-base"></div><small>IMAGE WITHHELD · PERMISSION PENDING</small>';return div;
}
function directionFromKind(k:Kind|"all"):Direction{
 return k==="compact"?"quiet-corner":k==="statement"?"centre-stage":
   k==="integrated"?"built-in":"all";
}
function guide():void{
 const root=$<HTMLElement>("directionOptions");root.replaceChildren();
 for(const d of directions.filter(x=>x.id!=="all")){
  const b=document.createElement("button");b.type="button";
  b.className="direction-option";b.dataset.direction=d.id;
  b.setAttribute("aria-pressed",String(kind===d.category));
  const label=document.createElement("strong");label.textContent=d.label;
  const note=document.createElement("span");note.textContent=d.guidance;
  const cue=document.createElement("small");cue.textContent="Explore the direction ↗";
  b.append(label,note,cue);
  b.addEventListener("click",()=>{
    kind=d.category;
    guide();drawFilters();drawCards();
    document.getElementById("projects")?.scrollIntoView({
      behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",
      block:"start"
    });
  });
  root.append(b);
 }
}
function drawFilters():void{
 const root=$<HTMLElement>("filters");root.replaceChildren();
 for(const [k,label] of categories){
  const b=document.createElement("button");b.type="button";b.textContent=label;
  b.setAttribute("aria-pressed",String(kind===k));
  b.addEventListener("click",()=>{kind=k;guide();drawFilters();drawCards()});
  root.append(b);
 }
}
function addComparisonLine(parent:HTMLElement,label:string,value:string):void{
 const row=document.createElement("div");row.className="comparison-line";
 const term=document.createElement("strong");term.textContent=label;
 const text=document.createElement("p");text.textContent=value;
 row.append(term,text);parent.append(row);
}
function renderComparison():void{
 const tray=$<HTMLElement>("compareTray");
 tray.hidden=comparison.count===0;
 const chosen=comparison.selected;
 const names=chosen.map(x=>x.title);
 $("compareStatus").textContent=comparison.count===1?
  names[0]+" selected. Add one more direction to compare.":
  comparison.count===2?"Comparing "+names.join(" with ")+".":"";
 const root=$<HTMLElement>("compareCards");root.replaceChildren();
 if(comparison.count<2)return;
 for(const study of chosen){
  const info=describeComparison(study);
  const article=document.createElement("article");article.className="compare-item";
  const eyebrow=document.createElement("span");eyebrow.className="eyebrow";
  eyebrow.textContent=info.format;
  const h=document.createElement("h4");h.textContent=info.title;
  article.append(eyebrow,h);
  addComparisonLine(article,"Design direction",info.direction);
  addComparisonLine(article,"Specialist review needed",info.manufacturerReview);
  const link=document.createElement("a");link.className="button line light";
  link.href=inspirationHref(study.id)??"/#architectureChooser";
  link.textContent=info.action;
  article.append(link);root.append(article);
 }
}
function compareToggle(p:Study):void{
 const state=comparison.toggle(p.id);
 if(state==="full"){
  $("count").textContent="Choose at most two directions. Remove one from comparison first.";
  return;
 }
 if(state==="invalid")return;
 drawCards();
 renderComparison();
 if(state==="selected"&&comparison.count===2){
  $<HTMLElement>("compareHeading").focus({preventScroll:true});
  $("compareTray").scrollIntoView({
    behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",
    block:"start"
  });
 }
}
function drawCards():void{
 const rows=browseStudies(directionFromKind(kind),q,sort),root=$<HTMLElement>("cards");
 root.replaceChildren();
 $("count").textContent=rows.length+" design "+(rows.length===1?"concept":"concepts")+
  (q.trim()?" matching the search":"")+" · Illustrations only";
 for(const p of rows){
  const wrapper=document.createElement("article");wrapper.className="concept-card";
  const b=document.createElement("button");b.type="button";b.className="card";
  b.setAttribute("aria-label","Explore conceptual "+p.title);
  const info=document.createElement("div");info.className="card-info";
  const type=document.createElement("span");type.className="eyebrow";type.textContent=kindLabel(p.kind);
  const title=document.createElement("h3");title.textContent=p.title;
  const text=document.createElement("p");text.textContent=p.description;
  const link=document.createElement("strong");link.textContent="Explore the concept ↗";
  info.append(type,title,text,link);
  const visual=media(p);visual.classList.add("concept-"+p.kind);
  b.append(visual,info);
  b.addEventListener("click",()=>open(p,b));
  const compareButton=document.createElement("button");
  compareButton.type="button";compareButton.className="compare-action";
  compareButton.setAttribute("aria-pressed",String(comparison.includes(p.id)));
  compareButton.setAttribute("aria-label",comparison.includes(p.id)?
   "Remove "+p.title+" from comparison":"Add "+p.title+" to comparison");
  compareButton.textContent=comparison.includes(p.id)?"✓ Added to comparison":"+ Compare this direction";
  compareButton.addEventListener("click",()=>compareToggle(p));
  wrapper.append(b,compareButton);root.append(wrapper);
 }
 if(!rows.length){
  const box=document.createElement("div");box.className="collection-empty";
  const message=document.createElement("p");
  message.textContent="No matching concepts. Try another design family or clear the search.";
  const clear=document.createElement("button");clear.type="button";
  clear.textContent="Show all designs";
  clear.addEventListener("click",()=>{
    kind="all";q="";sort="curated";
    $<HTMLInputElement>("search").value="";
    $<HTMLSelectElement>("order").value="curated";
    guide();drawFilters();drawCards();
  });
  box.append(message,clear);root.append(box);
 }
}
function refresh():void{
 if(!selected)return;
 const box=$<HTMLElement>("detailMedia");box.replaceChildren(media(selected,photo));
 const multiple=privateReview&&selected.photos.length>1;
 $<HTMLButtonElement>("previous").hidden=!multiple;$<HTMLButtonElement>("next").hidden=!multiple;
 $("photoCounter").textContent=multiple?(photo+1)+" of "+selected.photos.length:"";
}
function open(p:Study,from:HTMLElement):void{
 selected=p;trigger=from;photo=0;refresh();
 $("dialogKind").textContent=kindLabel(p.kind);
 const destination=inspirationHref(p.id);
 const link=$<HTMLAnchorElement>("styleDesignerLink");
 link.href=destination??"/#architectureChooser";
 $("dialogTitle").textContent=p.title;$("dialogText").textContent=p.description;
 $("overlay").hidden=false;document.body.classList.add("dialog-open");$<HTMLButtonElement>("close").focus();
}
function close():void{
 selected=null;$("overlay").hidden=true;document.body.classList.remove("dialog-open");trigger?.focus();trigger=null;
}
function move(by:number):void{if(selected&&privateReview){photo=(photo+by+selected.photos.length)%selected.photos.length;refresh()}}
$<HTMLInputElement>("search").addEventListener("input",e=>{q=(e.target as HTMLInputElement).value;drawCards()});
$<HTMLSelectElement>("order").addEventListener("change",e=>{
 sort=(e.target as HTMLSelectElement).value as CollectionSort;
 drawCards();
});
$("clearCompare").addEventListener("click",()=>{
 comparison.clear();drawCards();renderComparison();
});
$("close").addEventListener("click",close);$("previous").addEventListener("click",()=>move(-1));$("next").addEventListener("click",()=>move(1));
$("overlay").addEventListener("click",e=>{if(e.target===$("overlay"))close()});
document.addEventListener("keydown",e=>{
 if(!selected)return;
 if(e.key==="Escape"){e.preventDefault();close()}
 if(e.key==="ArrowLeft"){e.preventDefault();move(-1)}
 if(e.key==="ArrowRight"){e.preventDefault();move(1)}
 if(e.key==="Tab"){
  const focus=[...$("overlay").querySelectorAll<HTMLElement>('button:not([hidden]),a[href]')];
  if(!focus.length)return;
  if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus[focus.length-1].focus()}
  else if(!e.shiftKey&&document.activeElement===focus[focus.length-1]){e.preventDefault();focus[0].focus()}
 }
});
guide();drawFilters();drawCards();renderComparison();
if(CURRENT_MANUFACTURER_CATALOG.length!==0||
   Object.keys(PUBLIC_MANUFACTURER_SPEC_SHA256).length!==0)
 console.warn("Manufacturer public catalogue release requires independent source audit.");
void studies;
