import "./styles.css";
import {STUDIO_LOCAL_KEYS,eraseStudioLocalDrafts} from "../state/localData";
const app=document.querySelector<HTMLDivElement>("#privacyApp");
if(!app)throw Error("Missing preview privacy mount");
app.innerHTML=`
<a class="skip" href="#privacyMain">Skip to privacy details</a>
<header><a href="/" class="brand">AQUAFORM · ADIDO GROUP</a><nav aria-label="Site navigation"><a href="/">Studio</a><a href="/collection/">Collection</a></nav></header>
<main id="privacyMain">
<span class="eyebrow">NON-COMMERCIAL REVIEW</span><h1>Privacy and your choices.</h1>
<p class="notice">This describes the current experimental preview. A final legally reviewed policy and business contacts must be approved before customer enquiries or sales are enabled.</p>
<section><h2>Saved concepts</h2><p>Save on this device stores aquarium settings and a personal concept gallery in your browser's local storage for this site. No purchase or quotation is created. Shared design links contain a copy of the visual design in the URL fragment. Anyone receiving that link can view the concept.</p></section>
<section><h2>Room photographs and AI</h2><p>Your room photograph is processed in browser canvases for the local preview. The application does not intentionally upload its pixels to a server. The Clear photo control removes the current page's displayed photo and results. Trained AI model files may be downloaded from third-party providers when you request analysis, with a separate opt-in for relative depth. Model output cannot validate real-world installation.</p></section>
<section><h2>External services and sharing</h2><p>Google Fonts may load when the site opens. Optional AI analysis can fetch pretrained models from external hosts or a same-origin asset proxy. Hosting and third parties may process normal connection metadata. Using Share via WhatsApp sends the brief text to WhatsApp only when you choose it. The visual preview has no AQUAFORM analytics tracker.</p></section>
<section><h2>Your locally stored drafts</h2>
<p>Only the two AQUAFORM draft/gallery keys are erased below. This does not delete downloaded files, screenshots, copied links, AI model caches, server logs, or data at other websites.</p>
<p id="localStatus" role="status" aria-live="polite"></p>
<div class="erase"><label><input id="deleteConfirm" type="checkbox"> I want to permanently erase this browser's saved AQUAFORM designs.</label>
<button id="deleteDrafts" type="button" disabled>Erase my local designs</button>
<p id="eraseResult" role="status" aria-live="polite"></p></div></section>
<section><h2>Commercial privacy gates</h2><p>Manufacturer data exchange, quotation requests, accounts and payments are not active here. Launch requires approved identity, privacy terms, appropriate retention/deletion rules, partner permissions and security testing. No unverified privacy contact or retention duration is promised.</p></section>
<p class="return"><a href="/">Return to 3D designer ↗</a></p>
</main><footer>Development preview · Not an order or legal acceptance form</footer>`;
const status=document.getElementById("localStatus")!;
const confirmBox=document.getElementById("deleteConfirm") as HTMLInputElement;
const button=document.getElementById("deleteDrafts") as HTMLButtonElement;
const output=document.getElementById("eraseResult")!;
function count():number|null{
 try{return STUDIO_LOCAL_KEYS.filter(k=>localStorage.getItem(k)!==null).length}
 catch{return null}
}
function update():void{
 const n=count();
 status.textContent=n===null?"Browser storage is unavailable.":
   n===0?"No local AQUAFORM draft records detected.":n+" local AQUAFORM record(s) found.";
 button.disabled=!confirmBox.checked||n===null||n===0;
}
confirmBox.addEventListener("change",update);
button.addEventListener("click",()=>{
 if(!confirmBox.checked)return;
 if(!window.confirm("Erase this website's AQUAFORM saved design and concept gallery in this browser?"))return;
 const result=eraseStudioLocalDrafts(window.localStorage);
 confirmBox.checked=false;update();
 output.textContent=result.blocked.length?"Some draft records could not be removed.":
   "Local drafts erased. Other open studio tabs may need a reload.";
});
update();
