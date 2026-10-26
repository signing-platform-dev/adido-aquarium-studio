import {STAFF_HTML_V5C} from "./staff-page-stage5c.mjs";
/** User-visible staff dashboard. No outbound API, and the templates are previews. */
const pane=`
<section class="card" id="stage5d" aria-label="Operations oversight" hidden>
 <h2>Stage 5D · Operations and manual communication records</h2>
 <p class="muted">Operational dashboard only. It NEVER sends an email, WhatsApp, SMS or push notification. Only record actual external delivery after independently checking the recipient and lawful purpose.</p>
 <p id="dWriteState" class="muted" role="status">Checking operational access…</p>
 <button id="dRefresh" type="button">Refresh operations</button>
 <div class="dMetrics" id="dMetrics" role="group" aria-label="Aggregate operational counts"></div>
 <div class="grid">
  <div>
   <h3>Action queue</h3><div id="dTasks" class="rows" aria-live="polite"></div>
   <form id="dTaskForm" hidden>
    <h4>Assign a follow-up for the selected enquiry</h4>
    <label>Kind<select name="kind"><option value="review_enquiry">Review enquiry</option><option value="prepare_quote">Prepare quotation</option><option value="follow_up">Follow up</option><option value="check_installation">Review installation</option><option value="reconcile_payment">Reconcile payment</option></select></label>
    <label>Responsible team<select name="assignee"><option value="staff">Adido staff</option><option value="manufacturer">Manufacturer</option><option value="finance">Finance</option></select></label>
    <label>Due date<input type="date" name="dueDate" required></label>
    <label>Internal task notes (no extra contact data)<input name="details" minlength="8" maxlength="200" required></label>
    <button type="submit">Create internal task</button>
   </form>
   <form id="dTaskCloseForm" hidden>
    <h4>Record completion of selected task</h4>
    <p id="dTaskToClose" class="muted"></p>
    <label>Evidence reference<input name="evidence" minlength="8" maxlength="200" required></label>
    <label><input type="checkbox" name="confirmComplete" style="min-height:auto;width:auto" required> The task was actually completed</label>
    <button type="submit">Record completed task</button>
   </form>
  </div>
  <div>
   <h3>Manual communication record</h3>
   <p class="muted">Draft safe templates, then contact the recipient outside AQUAFORM. There is no automatic delivery or marketing subscription.</p>
   <div id="dCommunications" class="rows" aria-live="polite"></div>
   <form id="dDraftForm" hidden>
    <h4>Create draft for the selected enquiry</h4>
    <label>Template<select name="template">
      <option value="enquiry_ack">Enquiry acknowledgement</option>
      <option value="quote_available">Issued quotation available</option>
      <option value="order_progress">Order progress</option>
      <option value="handover_review">Handover review</option>
      <option value="maker_review">Manufacturer review request</option>
    </select></label>
    <label>Manual channel<select name="channel"><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="phone">Telephone</option><option value="in_person">In person</option></select></label>
    <button type="submit">Draft communication (do not send)</button>
   </form>
   <div id="dPreview" class="dPreview" role="status"></div>
   <form id="dRecordForm" hidden>
    <h4>Document a communication already delivered externally</h4>
    <p id="dRecordTarget" class="muted"></p>
    <label>External delivery evidence<input name="reference" minlength="8" maxlength="180" required></label>
    <label><input type="checkbox" name="confirmExternalDelivery" style="min-height:auto;width:auto" required> I actually contacted the intended recipient through the recorded channel and have evidence</label>
    <button type="submit">Record external delivery — does not send</button>
   </form>
  </div>
 </div>
 <p class="muted">Aggregate counts are derived from existing records, not visitor tracking or sales guarantees. Finance and manufacture actions still require independent human approvals.</p>
</section>
<style>
#stage5d[hidden],#stage5d [hidden]{display:none!important}#stage5d{margin-top:20px}
#stage5d .dMetrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:18px 0}
#stage5d .dMetrics span{padding:13px;border-radius:9px;background:#eaf4eb;border:1px solid #c9decf;font-size:12px;line-height:1.6;color:#205941}
#stage5d .dMetrics b{display:block;font-size:20px}
#stage5d h4{font-size:13px;margin-bottom:8px}#stage5d form{border-top:1px solid #d2e3d4;margin-top:15px;padding-top:12px}
#stage5d .dRow{padding:10px;border:1px solid #cbded0;border-radius:8px;background:#f4f9f4;font-size:12px;overflow-wrap:anywhere}
#stage5d .dRow button{padding:7px 10px;margin:7px 5px 0 0;font-size:11px}
#stage5d .dPreview{white-space:pre-wrap;overflow-wrap:anywhere;background:#edf6ef;padding:12px;border-radius:8px;margin:10px 0;font-size:12px}
@media(max-width:780px){#stage5d .dMetrics{grid-template-columns:repeat(2,minmax(0,1fr))}#stage5d .grid{grid-template-columns:1fr}}
</style>`;
const script=`
const dEl=id=>document.getElementById(id);
const dApi=async(route,body)=>api("/api/commerce/admin/operations"+route,body===undefined?undefined:{
  method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)
});
let dSelectedComm=null,dSelectedTask=null,dCanWrite=false;
function dItem(root,text,buttons=[]){
 const box=document.createElement("div");box.className="dRow";const label=document.createElement("div");
 label.textContent=text;box.append(label);
 for(const item of buttons){const b=document.createElement("button");b.type="button";
   b.textContent=item.label;b.addEventListener("click",item.action);box.append(b)}
 root.append(box);
}
async function dRefresh(){
 if(!role)return;
 const [metrics,readiness,comms,tasks]=await Promise.all([
   dApi("/summary"),dApi("/readiness"),
   role.finance&&!role.staff&&!role.manufacturer?Promise.resolve({communications:[]}):dApi("/communications"),
   dApi("/tasks")
 ]);
 dCanWrite=readiness.writingEnabled===true;
 dEl("dWriteState").textContent=dCanWrite?
   "Internal operational edits allowed. No automatic messaging transport is installed.":
   "Read-only: operational writes are disabled until both business and operations approvals exist. No messaging transport is installed.";
 dEl("dTaskForm").hidden=!(dCanWrite&&role.staff);
 dEl("dDraftForm").hidden=!(dCanWrite&&role.staff);
 const counters=dEl("dMetrics");counters.replaceChildren();
 for(const [label,count] of [
   ["Open enquiries",metrics.openEnquiries],["Overdue follow-ups",metrics.overdueTasks],
   ["Pending manual drafts",metrics.pendingManualDrafts],["Externally contacted (recorded)",metrics.recordedExternalCommunications],
   ["Open action items",metrics.openTasks]
 ]){const tile=document.createElement("span");const number=document.createElement("b");
   number.textContent=String(count);tile.append(number,document.createTextNode(label));counters.append(tile)}
 const taskList=dEl("dTasks");taskList.replaceChildren();
 for(const task of tasks.tasks){
   const actions=task.status==="open"&&dCanWrite&&(role.staff||role[task.assignee])?
   [{label:"Record completion",action:()=>{dSelectedTask=task;dEl("dTaskCloseForm").hidden=false;
     dEl("dTaskToClose").textContent=task.ticket+" · "+task.kind+" · due "+task.due_date}}]:[];
   dItem(taskList,task.ticket+" · "+task.kind.replaceAll("_"," ")+" · "+task.assignee+
     " · "+task.status+" · due "+task.due_date+" · "+task.details,actions);
 }
 if(!tasks.tasks.length)taskList.textContent="No recorded operational tasks.";
 const contact=dEl("dCommunications");contact.replaceChildren();
 for(const row of comms.communications){
   const actions=[{label:"View template",action:async()=>{
     try{const p=await dApi("/communications/"+row.id+"/preview");dEl("dPreview").textContent=p.preview+
       "\\nThis is a preview; no communication has been transmitted.";}
     catch(e){message(e.message,true)}
   }}];
   if(dCanWrite&&role.staff&&row.status==="draft")actions.push({
     label:"Record external contact",action:()=>{
       dSelectedComm=row;dEl("dRecordForm").hidden=false;
       dEl("dRecordTarget").textContent=row.ticket+" · "+row.template+" · "+row.channel+
         ". Only submit evidence after actual recipient contact.";
     }
   });
   dItem(contact,row.ticket+" · "+row.template+" · "+row.channel+" · "+row.status,actions);
 }
 if(!comms.communications.length)contact.textContent="No communication drafts or delivery evidence.";
}
dEl("dRefresh").addEventListener("click",()=>dRefresh().catch(e=>message(e.message,true)));
dEl("dTaskForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!selected) return message("Select an enquiry before creating a task",true);
 try{const d=new FormData(e.target);await dApi("/tasks",{
   ticket:selected.ticket,kind:d.get("kind"),assignee:d.get("assignee"),
   dueDate:d.get("dueDate"),details:d.get("details")});
 e.target.reset();message("Internal task created");await dRefresh();
 }catch(err){message(err.message,true)}
});
dEl("dTaskCloseForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!dSelectedTask)return;
 try{const d=new FormData(e.target);await dApi("/tasks/"+dSelectedTask.id+"/complete",{
   revision:dSelectedTask.revision,evidence:d.get("evidence"),confirmComplete:d.has("confirmComplete")});
 e.target.reset();e.target.hidden=true;dSelectedTask=null;await dRefresh();
 message("Follow-up completion recorded with evidence.");
 }catch(err){message(err.message,true)}
});
dEl("dDraftForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!selected)return message("Select an enquiry before drafting",true);
 try{const d=new FormData(e.target);
 const result=await dApi("/communications",{
  ticket:selected.ticket,template:d.get("template"),channel:d.get("channel"),
  sourceRevision:selected.revision});
 dEl("dPreview").textContent=result.preview+"\\nDRAFT ONLY: no message has been sent.";
 message("Communication template saved as unsent draft.");await dRefresh();
 }catch(err){message(err.message,true)}
});
dEl("dRecordForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!dSelectedComm)return;
 try{const d=new FormData(e.target);
 await dApi("/communications/"+dSelectedComm.id+"/record",{
   revision:dSelectedComm.revision,reference:d.get("reference"),
   confirmExternalDelivery:d.has("confirmExternalDelivery")
 });e.target.reset();e.target.hidden=true;dSelectedComm=null;
 await dRefresh();message("External communication evidence recorded; AQUAFORM did not send it.");
 }catch(err){message(err.message,true)}
});
const dDetect=setInterval(()=>{
 if(role){clearInterval(dDetect);dEl("stage5d").hidden=false;
   dRefresh().catch(e=>message(e.message,true))}
},100);setTimeout(()=>clearInterval(dDetect),15000);
`;
export const STAFF_HTML_V5D=STAFF_HTML_V5C.replace("</main><script>",pane+"</main><script>")
  .replace("</script></body></html>",script+"</script></body></html>");
