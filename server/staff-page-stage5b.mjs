import {STAFF_HTML} from "./staff-page.mjs";
/** Secure staff-only document. Existing Cloudflare Access checks remain unchanged. */
const section=`
<section class="card" id="stage5b" aria-label="Manufacturer catalogue and order workflow">
<h2>Stage 5B · Manufacturer catalogue and order history</h2>
<p class="muted">Catalogue entries and drafts are internal. No price or product is publicly advertised, and recording external quotation delivery does not itself send a message.</p>
<div class="grid">
<div><h3>Manufacturer catalogue</h3><button type="button" id="bCatalogRefresh">Refresh catalogue</button>
<div id="bCatalogList" class="rows" aria-live="polite"></div>
<form id="bCatalogForm" hidden>
<label>Catalogue reference<input name="sku" required maxlength="40" placeholder="AQ-CABINET-001"></label>
<label>Manufacturer's item name<input name="name" required maxlength="120"></label>
<label>Format<select name="family"><option value="compact">Compact</option><option value="statement">Statement</option><option value="integrated">Integrated</option></select></label>
<label>Verified specifications<textarea name="specification" required maxlength="1200" placeholder="Actual dimensions and materials, subject to engineering review"></textarea></label>
<label>Description<textarea name="description" maxlength="800"></textarea></label>
<button type="submit">Save internal catalogue draft</button></form>
<form id="bApprovalForm" hidden>
<label>Reference awaiting approval<input name="sku" placeholder="AQ-CABINET-001" maxlength="40" required></label>
<label>Manufacturer's documentary approval reference<input name="evidence" minlength="8" maxlength="200" required></label>
<label><input type="checkbox" name="confirmManufacturing" required style="width:auto;min-height:auto"> I have verified the manufacturing specification</label>
<button type="submit">Approve internal catalogue item</button></form>
</div>
<div><h3>Selected enquiry · verified operations</h3>
<p id="bSelection" class="muted">Select an enquiry above to work with its quote and manufacturing record.</p>
<form id="bIssueForm" hidden><p class="muted">Only record this after an approved quote has genuinely been sent outside AQUAFORM.</p>
<label>External delivery channel<select name="channel"><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="in_person">In person</option><option value="other">Other</option></select></label>
<label>Real delivery evidence reference<input name="reference" minlength="8" maxlength="200" required></label>
<button type="submit">Record manual quote delivery</button></form>
<div id="bDecision" class="muted" role="status"></div>
<div id="bMilestones" class="muted"></div>
<form id="bMilestoneForm" hidden>
<label>Next production milestone<select name="stage">
<option value="materials_reviewed">Materials reviewed</option>
<option value="fabrication_started">Fabrication started</option>
<option value="quality_review">Quality review</option>
<option value="ready_for_handover">Ready for handover</option>
<option value="handover_recorded">Handover recorded</option></select></label>
<label>Documentary evidence or internal reference<input name="evidence" maxlength="240" minlength="8" required></label>
<button type="submit">Record milestone</button></form>
<p class="muted">No automatic manufacturer notifications, financial transactions or commission payments occur here.</p>
</div></div></section>
<style>
#stage5b{margin-top:20px}#stage5b .rows{margin:15px 0;gap:10px}
#stage5b .catalogue-entry{padding:10px;border:1px solid #c3daca;border-radius:8px;background:#f4f9f4;font-size:12px}
#stage5b .catalogue-entry b{display:block;color:#205744}
#stage5b .approved{color:#187a4a;font-weight:800}#stage5b .draft{color:#9a7040;font-weight:800}
#stage5b form{padding:15px 0;border-top:1px solid #c9decf;margin:12px 0}
#stage5b .grid>div{min-width:0}#stage5b [hidden]{display:none!important}
</style>`;
const script=`
const b5=id=>document.getElementById(id);
async function bRefreshCatalogue(){
 if(!role)return;
 const response=await api("/api/commerce/admin/catalogue");
 const root=b5("bCatalogList");root.replaceChildren();
 for(const item of response.products){
   const el=document.createElement("div");el.className="catalogue-entry";
   const h=document.createElement("b");h.textContent=item.sku+" · "+item.name;el.append(h);
   const text=document.createElement("span");text.textContent=item.family+" · "+item.specification;el.append(text);
   const status=document.createElement("p");status.className=item.approval_status==="approved"?"approved":"draft";
   status.textContent="Manufacturer status: "+item.approval_status;el.append(status);
   root.append(el);
 }
 if(!response.products.length)root.textContent="No manufacturer-authored catalogue entries yet.";
 b5("bCatalogForm").hidden=!role.manufacturer;
 b5("bApprovalForm").hidden=!role.manufacturer;
}
async function bLoadEnquiry(){
 if(!selected||!role)return;
 b5("bSelection").textContent="Ticket: "+selected.ticket+" · Status: "+selected.status;
 b5("bIssueForm").hidden=!(role.staff&&selected.status==="reviewing"&&selected.quote_status==="approved");
 const decisions=await api("/api/commerce/admin/requests/"+selected.ticket+"/decision");
 const value=decisions.decision;
 b5("bDecision").textContent=value?"Customer receipt response: "+value.decision+
   " ("+value.recorded_at+"). Confirm identity and evidence independently before changing order status.":
   "No private receipt response is recorded for this quotation.";
 const milestones=await api("/api/commerce/admin/requests/"+selected.ticket+"/milestones");
 const list=b5("bMilestones");list.replaceChildren();
 for(const record of milestones.milestones){
   const p=document.createElement("p");
   p.textContent=record.stage.replaceAll("_"," ")+" · "+record.evidence+" · "+record.recorded_at;list.append(p);
 }
 if(!milestones.milestones.length)list.textContent="No production milestones recorded.";
 const allowed=["accepted","in_production","ready","completed"].includes(selected.status);
 b5("bMilestoneForm").hidden=!(role.staff&&allowed);
 const choices=[...b5("bMilestoneForm").querySelectorAll("option")];
 const next=milestones.milestones.length;
 choices.forEach((option,i)=>{option.disabled=i!==next;option.selected=i===next});
 if(next>=choices.length)b5("bMilestoneForm").hidden=true;
}
const bOldLoad=load;
load=async ticket=>{await bOldLoad(ticket);await bLoadEnquiry()};
const bOldReload=reload;
reload=async()=>{await bOldReload();if(role)await bRefreshCatalogue()};
b5("bCatalogRefresh").addEventListener("click",()=>bRefreshCatalogue().catch(e=>message(e.message,true)));
b5("bCatalogForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=new FormData(e.target);
 try{await api("/api/commerce/admin/catalogue",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(Object.fromEntries(form))});
 message("Draft catalogue entry saved. Manufacturer approval still required.");await bRefreshCatalogue();}
 catch(err){message(err.message,true)}
});
b5("bApprovalForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=new FormData(e.target);
 try{await api("/api/commerce/admin/catalogue/"+encodeURIComponent(form.get("sku"))+"/approve",{
 method:"POST",headers:{"content-type":"application/json"},
 body:JSON.stringify({evidence:form.get("evidence"),confirmManufacturing:form.has("confirmManufacturing")})});
 message("Catalogue specification approved for internal use only.");await bRefreshCatalogue();}
 catch(err){message(err.message,true)}
});
b5("bIssueForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=new FormData(e.target);
 try{await submit(e.target,"issue",{channel:form.get("channel"),reference:form.get("reference")})}
 catch(err){message(err.message,true)}
});
b5("bMilestoneForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=new FormData(e.target);
 try{await submit(e.target,"milestones",{stage:form.get("stage"),evidence:form.get("evidence")})}
 catch(err){message(err.message,true)}
});
`;
export const STAFF_HTML_V5B=STAFF_HTML.replace("</main><script>",section+"</main><script>")
  .replace("</script></body></html>",script+"</script></body></html>");
