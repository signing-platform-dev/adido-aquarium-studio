import "./stage5.css";
import {loadPrivateQuote} from "./stage5b-customer";
import {loadDesign,cloneDesign,validateDesign,type AquariumDesign} from "../state/design";

type IntakeConfig={acceptingRequests:boolean;sitekey:string|null;privacyUrl:string|null;message:string};
interface TurnstileAPI {
  render(el:HTMLElement,settings:{sitekey:string;callback:(token:string)=>void;"expired-callback":()=>void}):string;
  reset(id?:string):void;
}
declare global { interface Window { turnstile?:TurnstileAPI } }

const root=document.createElement("section");
root.className="commerce-area";
root.setAttribute("aria-label","Aquarium quotation requests and tracking");
root.id="commerceArea";
root.innerHTML=`
  <div class="commerce-head">
    <div><span class="eyebrow">05 / From design to a real enquiry</span>
      <h2>Designed by you.<br><em>Reviewed by experts.</em></h2>
      <p>Send your current aquarium concept to Adido Group for human review. A request is not an order or an engineering approval. Only the manufacturer can verify feasibility and supply an actual quotation.</p>
    </div><div class="commerce-step">STAGE 5A<br>ENQUIRY WORKFLOW</div>
  </div>
  <div class="commerce-grid">
    <div class="commerce-card"><span class="eyebrow">01 / Your design brief</span>
      <h3>Make it real.</h3>
      <p>Your latest saved dimensions, stand preference, equipment options and decorative references are gathered when you submit. We do not attach your private room photograph or depth analysis.</p>
      <div class="commerce-spec" id="commerceSpec"></div>
      <button type="button" class="subtle commerce-brief" id="commerceBrief">Open current design brief</button>
      <p class="commerce-note">There is no automatic stock reservation, price, manufacture date or warranty promise.</p>
    </div>
    <div class="commerce-card">
      <span class="eyebrow">02 / Manufacturer review request</span><h3>Ask for a quotation.</h3>
      <p class="commerce-notice" id="commerceAvailability" role="status">Checking whether online requests are open…</p>
      <form id="commerceForm" hidden>
        <div class="commerce-fields">
          <label>Your name<input name="name" autocomplete="name" minlength="2" maxlength="100" required></label>
          <label>Email for a reply<input name="email" type="email" autocomplete="email" maxlength="160" required></label>
          <label>WhatsApp / phone<input name="phone" type="tel" autocomplete="tel" minlength="7" maxlength="32" required></label>
          <label>City / installation area<input name="location" autocomplete="address-level2" minlength="2" maxlength="100" placeholder="e.g. Accra, Ghana" required></label>
        </div>
        <label>Anything the manufacturer should know? (optional)<textarea name="note" maxlength="600" placeholder="Preferred use, design constraints or delivery questions. Do not include payment card data."></textarea></label>
        <label class="commerce-consent"><input name="consent" type="checkbox" required>
          <span>I have read the <a id="commercePrivacy" target="_blank" rel="noopener noreferrer">privacy notice</a> and consent to Adido Group storing my details and design for a quotation response.</span>
        </label>
        <div id="commerceTurnstile"></div>
        <button type="submit" id="commerceSend" class="primary commerce-send">Send for human review</button>
        <p class="commerce-feedback" id="commerceFeedback" role="status" aria-live="polite"></p>
      </form>
      <div id="commerceReceipt" class="commerce-receipt" hidden>
        <strong>Your request was received — this is NOT an order.</strong>
        <p>Save the private receipt below. It includes a secret tracking key. Anyone with it can see the progress status; do not share it publicly.</p>
        <textarea id="commerceReceiptText" readonly aria-label="Private tracking receipt"></textarea>
        <button class="subtle" id="commerceDownloadReceipt" type="button">Download private receipt</button>
      </div>
      <button type="button" id="commerceFallback" class="subtle" hidden>Open design brief instead</button>
    </div>
  </div>
  <nav class="commerce-jump" aria-label="Continue designing">
    <a href="/collection/#projects">← Browse inspirations</a>
    <a href="#designWorkspace">Edit 3D aquarium</a>
    <button id="commerceRoomButton" type="button" class="subtle">Preview aquarium in your room</button>
  </nav>
  <div class="commerce-track">
    <div><span class="eyebrow">03 / Already submitted?</span><h3>Check your request.</h3>
    <p>Use the ticket and private key from your receipt. This shows only progress, not customer details, payment information or a binding offer.</p></div>
    <form id="commerceTrackForm"><label>Ticket<input name="ticket" maxlength="45" placeholder="AQ-…"
      autocomplete="off" required></label><label>Private tracking key<input name="secret" maxlength="64" minlength="64" placeholder="64-character private key"
      autocomplete="off" required></label><button type="submit" class="subtle">Check progress</button>
      <output id="commerceTrackOutput" aria-live="polite"></output><div id="commercePrivateQuote" class="commerce-private-quote"></div></form>
  </div>`;
const actions=document.querySelector(".footer-actions");
if(actions) actions.insertAdjacentElement("beforebegin",root);
else document.querySelector("main")?.append(root);

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const status=$<HTMLParagraphElement>("commerceAvailability");
const form=$<HTMLFormElement>("commerceForm");
const fallback=$<HTMLButtonElement>("commerceFallback");
const feedback=$<HTMLParagraphElement>("commerceFeedback");
const receipt=$<HTMLDivElement>("commerceReceipt");
let config:IntakeConfig|null=null;
let challengeId:string|undefined;
let challengeToken="";
let privateReceipt="";
let liveDesign:AquariumDesign|null=null;
/** The main editor owns the current draft, while this module owns commerce state.
 * Capture a validated local snapshot before painting or submitting a request.
 */
function currentDesign():AquariumDesign{
  return cloneDesign(liveDesign??loadDesign());
}
window.addEventListener("aquaform:designchange",event=>{
  if(!(event instanceof CustomEvent))return;
  const safe=validateDesign(event.detail);
  if(!safe)return;
  liveDesign=cloneDesign(safe);
  updateSpec();
});

function updateSpec():void{
  const d=currentDesign();
  const el=$<HTMLDivElement>("commerceSpec");
  el.replaceChildren();
  const rows=[["Dimensions",d.widthCm+" × "+d.depthCm+" × "+d.heightCm+" cm"],
    ["Architecture",d.structure.family+" · "+d.options.finish+" finish"],
    ["Stand",d.options.standType+" · "+d.structure.canopy+" canopy"],
    ["Water",d.options.waterSystem],
    ["Service",d.options.services],["Visual pieces",String(d.placements.length)]];
  for(const [label,value] of rows){
    const item=document.createElement("p"),heading=document.createElement("strong"),text=document.createElement("span");
    heading.textContent=label;text.textContent=value;item.append(heading,text);el.append(item);
  }
}
updateSpec();
root.addEventListener("focusin",updateSpec);
root.addEventListener("pointerenter",updateSpec,{passive:true});
$("commerceRoomButton").addEventListener("click",()=>{
  document.querySelector<HTMLButtonElement>("#openRoomPlanner")?.click();
});
$("commerceBrief").addEventListener("click",()=>{
  document.querySelector<HTMLButtonElement>("#briefButton")?.click();
});
fallback.addEventListener("click",()=>document.querySelector<HTMLButtonElement>("#briefButton")?.click());

function showDisabled(message:string):void{
  status.textContent=message+" You can still prepare and export your design brief on this device.";
  form.hidden=true;fallback.hidden=false;
}
async function loadChallenge(sitekey:string):Promise<void>{
  if(!window.turnstile){
    await new Promise<void>((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async=true;script.defer=true;script.onload=()=>resolve();
      script.onerror=()=>reject(new Error("Verification service unavailable"));document.head.append(script);
    });
  }
  if(!window.turnstile)throw new Error("Verification did not load");
  challengeId=window.turnstile.render($("commerceTurnstile"),{
    sitekey,callback:token=>{challengeToken=token},
    "expired-callback":()=>{challengeToken=""}
  });
}
async function checkIntake():Promise<void>{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
  try{
    const response=await fetch("/api/commerce/config",{signal:ctrl.signal,cache:"no-store"});
    if(!response.ok)throw new Error("No intake API configured");
    config=await response.json() as IntakeConfig;
    if(!config.acceptingRequests || !config.sitekey || !config.privacyUrl) {
      showDisabled(config.message||"Online requests are not yet open.");return;
    }
    const url=new URL(config.privacyUrl,location.origin);
    if(url.protocol!=="https:")throw new Error("Privacy notice is not configured securely");
    $<HTMLAnchorElement>("commercePrivacy").href=url.toString();
    await loadChallenge(config.sitekey);
    status.textContent="Online quotation enquiries are open. We will review your request; no automatic price or order is created.";
    form.hidden=false;
    fallback.hidden=true;
  }catch{showDisabled("Online quotation intake is not connected yet.");}
  finally{clearTimeout(timer)}
}
void checkIntake();

form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!config?.acceptingRequests || !challengeToken){feedback.textContent="Complete the human verification before sending.";return}
  const d=currentDesign(),fields=new FormData(form);
  if(!form.reportValidity())return;
  if(!fields.get("consent")){feedback.textContent="Consent is required.";return}
  const button=$<HTMLButtonElement>("commerceSend");
  button.disabled=true;feedback.textContent="Submitting securely…";
  try{
    const response=await fetch("/api/commerce/requests",{
      method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
      body:JSON.stringify({name:fields.get("name"),email:fields.get("email"),
        phone:fields.get("phone"),location:fields.get("location"),note:fields.get("note"),
        consent:true,consentVersion:"commerce-2026-10-26",design:d,
        turnstileToken:challengeToken})
    });
    const result=await response.json() as {ticket?:string;secret?:string;error?:string};
    if(!response.ok||!result.ticket||!result.secret)throw new Error(result.error||"Request not recorded");
    privateReceipt=["AQUAFORM — PRIVATE QUOTATION REQUEST RECEIPT",
      "NOT AN ORDER OR QUOTATION","Ticket: "+result.ticket,"Private tracking key: "+result.secret,
      "Tracking page: "+location.origin+location.pathname,
      "Created: "+new Date().toISOString(),
      "Keep this private. No price, production date or order is guaranteed."].join("\n");
    $<HTMLTextAreaElement>("commerceReceiptText").value=privateReceipt;
    receipt.hidden=false;form.hidden=true;feedback.textContent="";
    receipt.scrollIntoView({behavior:"smooth",block:"nearest"});
  }catch(err){
    feedback.textContent=err instanceof Error?err.message:"Unable to send. Please retry.";
    challengeToken="";if(challengeId)window.turnstile?.reset(challengeId);
  }finally{button.disabled=false}
});
$("commerceDownloadReceipt").addEventListener("click",()=>{
  if(!privateReceipt)return;
  const url=URL.createObjectURL(new Blob([privateReceipt],{type:"text/plain"}));
  const anchor=document.createElement("a");anchor.href=url;anchor.download="AQUAFORM-private-request-receipt.txt";
  anchor.click();setTimeout(()=>URL.revokeObjectURL(url),2500);
});
let activeTrackingRequest:AbortController|null=null;
$<HTMLFormElement>("commerceTrackForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const values=new FormData(e.target as HTMLFormElement);
  // A later receipt supersedes any earlier tracking/quote request.
  // Prevent stale async responses from revealing the previous quote.
  activeTrackingRequest?.abort();
  const controller=new AbortController();
  activeTrackingRequest=controller;
  const result=$<HTMLOutputElement>("commerceTrackOutput");
  result.textContent="Checking…";
  $<HTMLDivElement>("commercePrivateQuote").replaceChildren();
  try{
    const response=await fetch("/api/commerce/track",{
      method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
      signal:controller.signal,
      body:JSON.stringify({ticket:String(values.get("ticket")).trim().toUpperCase(),
        secret:String(values.get("secret")).trim()})
    });
    if(controller.signal.aborted)return;
    const data=await response.json() as {
      status?:string;updatedAt?:string;quoteReady?:boolean;error?:string;
      lastRecordedMilestone?:string;notice?:string;paymentAvailable?:boolean;
    };
    if(controller.signal.aborted)return;
    if(!response.ok)throw new Error(data.error||"Tracking temporarily unavailable");
    const label=(data.status||"unknown").replaceAll("_"," ");
    const stage=data.lastRecordedMilestone?
      ". Latest staff-recorded milestone: "+data.lastRecordedMilestone.replaceAll("_"," ")+
      " (not independent delivery verification).":"";
    result.textContent="Enquiry status: "+label+
      ". Updated: "+(data.updatedAt||"unknown")+
      stage+
      (data.quoteReady?". A manually issued quotation can be reviewed below.":
        ". No issued quotation is available here.")+
      ". No payment is collected online.";
    const privateQuote=$<HTMLDivElement>("commercePrivateQuote");
    if(data.quoteReady===true&&data.paymentAvailable===false){
      void loadPrivateQuote(privateQuote,String(values.get("ticket")).trim().toUpperCase(),
        String(values.get("secret")).trim(),controller.signal);
    }
  }catch(err){
    if(controller.signal.aborted)return;
    result.textContent=err instanceof Error?err.message:"Tracking failed";
  }
});
// The form does not persist visitor contact information in localStorage.
