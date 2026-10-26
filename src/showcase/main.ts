import "./styles.css";
import { inspirationHref } from "../journey/flow";
import {studies,categories,selectStudies,reviewPhotoUrl,type Study,type Kind} from "./projects";
const app=document.querySelector<HTMLElement>("#showcase");if(!app)throw Error("No showcase mount");
const privateReview=import.meta.env.DEV && import.meta.env.VITE_PRIVATE_MEDIA_REVIEW==="1";
app.innerHTML=`
<header class="nav"><a href="/" class="brand">AQUAFORM <small>DESIGN STUDIO · ADIDO GROUP</small></a><nav><a href="#projects">The collection</a><a class="button line" href="/#designWorkspace">3D Studio ↗</a></nav></header>
<main><section class="hero"><div class="intro"><span class="eyebrow">AQUAFORM / PRIVATE DESIGN REFERENCE ATELIER</span><h1>Water, designed<br><em>for living.</em></h1>
<p>Imagine aquariums as part of your room: sculptural cabinetry, architectural installations, intimate corners and tranquil interiors.</p>
<div class="actions"><a class="button primary" href="#projects">Explore inspirations</a><a href="/">Open the 3D designer ↗</a></div>
<small>These photographs remain private, with permission and manufacturing attribution still to be verified.</small></div>
<div class="hero-visual" aria-label="Abstract illustrated aquarium furniture concept"><div class="wall"></div><div class="tv"></div>
<div class="tank"><div class="plant one"></div><div class="plant two"></div><div class="rock"></div><div class="waterline"></div></div>
<div class="cabinet"><i></i><i></i><i></i></div><span>Concept illustration · not a photograph of completed work</span></div></section>
<section class="path"><div><b>01</b><strong>Explore the form</strong><span>See potential cabinet and integration styles.</span></div>
<div><b>02</b><strong>Design in 3D</strong><span>Change dimensions, furnishings and aquatic decoration.</span></div>
<div><b>03</b><strong>Request expert review</strong><span>Manufacturer approval is required before a quotation.</span></div></section>
<section id="projects" class="projects"><div class="section-head"><div><span class="eyebrow">CURATED REFERENCES / 01</span><h2>Composed for real spaces.</h2>
<p>Editorial design studies from photographs privately supplied for review. These are not yet approved portfolio claims or a live product catalogue.</p></div>
<a class="button line light" href="/">Design your aquarium ↗</a></div>
<div class="tools"><div class="filters" id="filters" aria-label="Filter design references"></div>
<label class="search"><span class="sr">Search reference designs</span><input id="search" type="search" placeholder="Search designs…" maxlength="90"></label></div>
<p id="count" class="count" role="status" aria-live="polite"></p><div id="cards" class="cards"></div></section>
<section class="closing"><span class="eyebrow">THE ART OF AN AQUATIC INTERIOR</span><h2>More than an aquarium.<br><em>A part of your home.</em></h2>
<p>We're building a manufacturing-first 3D experience for cabinetry, glass and aquatic environments. All configurations remain conceptual until a specialist approves them.</p><a class="button primary" href="/">Start creating ↗</a></section>
</main><footer>© AQUAFORM · ADIDO GROUP <span>Development preview · no products, prices or completed-project attribution implied</span></footer>
<div class="overlay" id="overlay" hidden><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
<button type="button" class="close" id="close" aria-label="Close details">×</button>
<div id="detailMedia"></div><div class="dialog-copy"><span class="eyebrow" id="dialogKind"></span><h2 id="dialogTitle"></h2>
<p id="dialogText"></p><p class="notice">Private design reference only. Publication rights, customer consent and project attribution remain unverified.</p>
<div class="arrows"><button id="previous" type="button">Previous image</button><span id="photoCounter"></span><button id="next" type="button">Next image</button></div>
<a href="/#architectureChooser" id="styleDesignerLink" class="button primary">Use this style as a 3D starting point ↗</a>
<p class="handoff-warning">Illustrative inspiration only. No photographs or unverified manufacturer claims are transferred.</p></div></section></div>`;
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let kind:Kind|"all"="all",q="",selected:Study|null=null,photo=0,trigger:HTMLElement|null=null;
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
 const div=document.createElement("div");div.className="placeholder";div.innerHTML='<div class="mini-tank"></div><div class="mini-base"></div><small>IMAGE WITHHELD · PERMISSION PENDING</small>';return div;
}
function drawFilters():void{
 const root=$<HTMLElement>("filters");root.replaceChildren();
 for(const [k,label] of categories){const b=document.createElement("button");b.type="button";b.textContent=label;
 b.setAttribute("aria-pressed",String(kind===k));b.addEventListener("click",()=>{kind=k;drawFilters();drawCards()});root.append(b)}
}
function drawCards():void{
 const rows=selectStudies(kind,q),root=$<HTMLElement>("cards");root.replaceChildren();
 $("count").textContent=rows.length+" design "+(rows.length===1?"reference":"references");
 for(const p of rows){const b=document.createElement("button");b.type="button";b.className="card";
  b.setAttribute("aria-label","Explore "+p.title);
  const info=document.createElement("div");info.className="card-info";
  const type=document.createElement("span");type.className="eyebrow";type.textContent=kindLabel(p.kind);
  const title=document.createElement("h3");title.textContent=p.title;
  const text=document.createElement("p");text.textContent=p.description;
  const link=document.createElement("strong");link.textContent="Explore reference ↗";
  info.append(type,title,text,link);b.append(media(p),info);b.addEventListener("click",()=>open(p,b));root.append(b);}
 if(!rows.length){const p=document.createElement("p");p.textContent="No references match. Try a broader search.";root.append(p)}
}
function refresh():void{
 if(!selected)return;
 const box=$<HTMLElement>("detailMedia");box.replaceChildren(media(selected,photo));
 const multiple=selected.photos.length>1;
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
function move(by:number):void{if(selected){photo=(photo+by+selected.photos.length)%selected.photos.length;refresh()}}
$<HTMLInputElement>("search").addEventListener("input",e=>{q=(e.target as HTMLInputElement).value;drawCards()});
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
drawFilters();drawCards();void studies;
