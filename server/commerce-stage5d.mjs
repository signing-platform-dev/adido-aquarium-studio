import {
  TEMPLATES,validateCommsDraft,validateExternalDispatch,validateTask,validateCompletion,
  validTicket,noticeText,operationsStats,ASSIGNEES
} from "./commerce-stage5d-model.mjs";
import {manualDispatchStillCurrent} from "./customer-tracking-stage34.mjs";

/** Stage 5D intentionally has no SMTP, WhatsApp API, SMS, queue producer,
 * external fetch call, web beacon or automated messages. Only staff-documented
 * manual communications and internal action queues are implemented. */
const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  "content-type":"application/json; charset=utf-8","cache-control":"no-store",
  "x-frame-options":"DENY","x-content-type-options":"nosniff","referrer-policy":"no-referrer"
}});
const fail=(message,status=400)=>respond({error:message},status);
const iso=()=>new Date().toISOString();
const approved=(env)=>env.BUSINESS_APPROVED==="true"&&env.ENABLE_OPERATIONS_WRITES==="true";
const uid=x=>typeof x==="string"&&/^[0-9a-f-]{36}$/.test(x);
async function read(db,sql,...args){return db.prepare(sql).bind(...args).first()}
async function rows(db,sql,...args){return (await db.prepare(sql).bind(...args).all()).results}
function actionError(e){
  const str=String(e?.message||e);
  if(/UNIQUE constraint|SQLITE_CONSTRAINT/i.test(str))return fail("This record was already created. Refresh before retrying.",409);
  if(/required|unknown|unavailable|Invalid|must|supported|status|changed|evidence|delivery|enquiry|task|channel|reference|documentary|record|not permitted/i.test(str))
    return fail(str,422);
  console.error("AQUAFORM Stage 5D operation failed",str);
  return fail("Private operations temporarily unavailable",503);
}
const canRead=identity=>Boolean(identity&&(identity.staff||identity.manufacturer||identity.finance));

export async function handle5DAdmin(request,env,identity,deps){
  const path=new URL(request.url).pathname,root="/api/commerce/admin/operations";
  if(path!==root&&!path.startsWith(root+"/"))return null;
  if(!canRead(identity))return fail("Appropriate staff access required",403);
  if(!env.DB)return fail("Operations database unavailable",503);
  const db=env.DB,method=request.method;
  if(method!=="GET"){
    if(!approved(env))return fail("Operational record changes have not been authorised",503);
    if(!deps.sameOrigin(request))return fail("Same-origin updates only",403);
  }
  try{
    if(path===root+"/readiness"&&method==="GET")
      return respond({writingEnabled:approved(env),outboundDeliveryEnabled:false,
        notice:"Manual communications only. No customer emails, SMS or WhatsApp are transmitted by AQUAFORM."});
    if(path===root+"/summary"&&method==="GET"){
      const statuses=await rows(db,"SELECT status,COUNT(*) AS n FROM enquiries GROUP BY status");
      const overdue=await read(db,"SELECT COUNT(*) AS n FROM operations_tasks WHERE status='open' AND due_date<?",iso().slice(0,10));
      const comms=await read(db,"SELECT COUNT(*) AS n FROM communication_records WHERE status='recorded_sent'");
      const pending=await read(db,"SELECT COUNT(*) AS n FROM communication_records WHERE status='draft'");
      const due=await read(db,"SELECT COUNT(*) AS n FROM operations_tasks WHERE status='open'");
      const monthly=await rows(db,"SELECT substr(created_at,1,7) AS month,COUNT(*) AS n FROM enquiries GROUP BY substr(created_at,1,7) ORDER BY month DESC LIMIT 6");
      return respond({...operationsStats(statuses,Number(overdue.n),Number(comms.n)),
        pendingManualDrafts:Number(pending.n),openTasks:Number(due.n),
        monthlyEnquiryCounts:monthly,writingEnabled:approved(env),
        outboundDeliveryEnabled:false,notice:"Aggregate internal operational records. No visitor tracking, customer-level analytics or automated sending."});
    }
    if(path===root+"/templates"&&method==="GET"){
      return respond({templates:Object.entries(TEMPLATES).map(([id,t])=>({id,label:t.label,recipient:t.recipient})),
        notice:"Template previews contain no customer contact information; check factual accuracy before any manual delivery."});
    }
    if(path===root+"/communications"){
      if(method==="GET"){
        if(!identity.staff&&!identity.manufacturer)return fail("Operational communications role required",403);
        const sql=identity.staff?
          "SELECT id,ticket,template,recipient,channel,source_revision,status,created_by,created_at,delivered_by,delivered_at,revision FROM communication_records ORDER BY created_at DESC LIMIT 100":
          "SELECT id,ticket,template,recipient,channel,source_revision,status,created_by,created_at,delivered_by,delivered_at,revision FROM communication_records WHERE recipient='manufacturer' ORDER BY created_at DESC LIMIT 100";
        return respond({communications:await rows(db,sql)});
      }
      if(method!=="POST")return fail("Method not supported",405);
      if(!identity.staff)return fail("Staff role required to compose customer communication drafts",403);
      const input=await deps.parseJSON(request,1800);
      if(!validTicket(input?.ticket))return fail("Valid AQ enquiry required",422);
      const row=await read(db,"SELECT ticket,status,revision FROM enquiries WHERE ticket=?",input.ticket);
      if(!row)return fail("Unknown enquiry",404);
      const x=validateCommsDraft(input,row);
      if(x.template==="quote_available"){
        const issued=await read(db,"SELECT ticket FROM quote_deliveries WHERE ticket=?",x.ticket);
        if(!issued)return fail("Manufacturer-issued quotation is required before this draft",422);
      }
      const id=crypto.randomUUID(),now=iso();
      await db.batch([
        db.prepare("INSERT INTO communication_records(id,ticket,template,recipient,channel,source_revision,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)")
          .bind(id,x.ticket,x.template,x.recipient,x.channel,x.sourceRevision,identity.email,now),
        db.prepare("INSERT INTO operations_audit(subject_id,actor,action,details,revision,created_at) VALUES(?,?,?,?,?,?)")
          .bind(id,identity.email,"communication_draft",x.template,0,now)
      ]);
      return respond({id,status:"draft",recipient:x.recipient,channel:x.channel,
        preview:noticeText(x.template,x.ticket),
        notice:"Preview only; NOT delivered. Independently check recipient, wording, lawful purpose and preferred contact channel."},201);
    }
    const commId=path.match(/^\/api\/commerce\/admin\/operations\/communications\/([0-9a-f-]{36})\/(preview|record|cancel)$/);
    if(commId){
      if(!identity.staff)return fail("Staff role required",403);
      const record=await read(db,"SELECT * FROM communication_records WHERE id=?",commId[1]);
      if(!record)return fail("Unknown communication record",404);
      if(commId[2]==="preview"&&method==="GET"){
        return respond({id:record.id,status:record.status,recipient:record.recipient,channel:record.channel,
          preview:noticeText(record.template,record.ticket),
          notice:"Preview text only. Verify with the customer/manufacturer; no message was sent."});
      }
      if(method!=="POST")return fail("Method not supported",405);
      const input=await deps.parseJSON(request,1200);
      if(!Number.isInteger(input.revision)||input.revision!==record.revision)
        return fail("Stale communication revision. Refresh before changing.",409);
      if(record.status!=="draft")return fail("Communication is no longer a draft",409);
      const now=iso();
      if(commId[2]==="record"){
        const current=await read(db,"SELECT status,revision FROM enquiries WHERE ticket=?",record.ticket);
        if(!manualDispatchStillCurrent(record,current,TEMPLATES[record.template]?.statuses))
          return fail("This manual communication draft refers to an outdated enquiry. Cancel and review a new draft.",409);
        const {reference}=validateExternalDispatch(input);
        const changes=await db.batch([
          db.prepare("UPDATE communication_records SET status='recorded_sent',external_reference=?,delivered_by=?,delivered_at=?,revision=revision+1 WHERE id=? AND status='draft' AND revision=?")
            .bind(reference,identity.email,now,record.id,record.revision),
          db.prepare("INSERT OR IGNORE INTO operations_audit(subject_id,actor,action,details,revision,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM communication_records WHERE id=? AND status='recorded_sent' AND revision=? AND delivered_by=? AND external_reference=?)")
            .bind(record.id,identity.email,"external_delivery_recorded",reference,record.revision+1,now,record.id,record.revision+1,identity.email,reference)
        ]);
        if(changes.some(r=>r.meta?.changes!==1))return fail("Communication changed while recording",409);
        return respond({id:record.id,status:"recorded_sent",
          notice:"Recorded an independently performed communication; this application did not send a message."});
      }
      const cancelled=await db.batch([
        db.prepare("UPDATE communication_records SET status='cancelled',revision=revision+1 WHERE id=? AND status='draft' AND revision=?")
          .bind(record.id,record.revision),
        db.prepare("INSERT OR IGNORE INTO operations_audit(subject_id,actor,action,details,revision,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM communication_records WHERE id=? AND status='cancelled' AND revision=?)")
          .bind(record.id,identity.email,"draft_cancelled","",record.revision+1,now,record.id,record.revision+1)
      ]);
      if(cancelled.some(r=>r.meta?.changes!==1))return fail("Communication already changed",409);
      return respond({id:record.id,status:"cancelled"});
    }
    if(path===root+"/tasks"){
      if(method==="GET"){
        const sql=identity.staff?
          "SELECT id,ticket,kind,assignee,details,due_date,status,created_by,created_at,completed_by,completed_at,revision FROM operations_tasks ORDER BY CASE WHEN status='open' THEN 0 ELSE 1 END,due_date ASC LIMIT 100":
          "SELECT id,ticket,kind,assignee,details,due_date,status,created_by,created_at,completed_by,completed_at,revision FROM operations_tasks WHERE assignee=? ORDER BY CASE WHEN status='open' THEN 0 ELSE 1 END,due_date ASC LIMIT 100";
        const role=identity.manufacturer?"manufacturer":"finance";
        return respond({tasks:await rows(db,sql,...(identity.staff?[]:[role]))});
      }
      if(method!=="POST")return fail("Method not supported",405);
      if(!identity.staff)return fail("Staff role required to assign follow-up work",403);
      const input=await deps.parseJSON(request,2000);
      if(!validTicket(input?.ticket))return fail("Valid AQ enquiry required",422);
      const row=await read(db,"SELECT ticket FROM enquiries WHERE ticket=?",input.ticket);
      if(!row)return fail("Unknown enquiry",404);
      const x=validateTask(input),id=crypto.randomUUID(),now=iso();
      await db.batch([
        db.prepare("INSERT INTO operations_tasks(id,ticket,kind,assignee,details,due_date,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)")
          .bind(id,input.ticket,x.kind,x.assignee,x.details,x.dueDate,identity.email,now),
        db.prepare("INSERT INTO operations_audit(subject_id,actor,action,details,revision,created_at) VALUES(?,?,?,?,?,?)")
          .bind(id,identity.email,"task_assigned",x.kind+" to "+x.assignee,0,now)
      ]);
      return respond({id,status:"open",assignee:x.assignee,dueDate:x.dueDate},201);
    }
    const taskDone=path.match(/^\/api\/commerce\/admin\/operations\/tasks\/([0-9a-f-]{36})\/complete$/);
    if(taskDone){
      if(method!=="POST")return fail("Method not supported",405);
      const x=await deps.parseJSON(request,1400);
      const task=await read(db,"SELECT * FROM operations_tasks WHERE id=?",taskDone[1]);
      if(!task)return fail("Unknown follow-up task",404);
      if(!identity.staff&&!identity[task.assignee])
        return fail("Task must be completed by its assignee or staff",403);
      if(!Number.isInteger(x.revision)||task.revision!==x.revision||task.status!=="open")
        return fail("Task changed; refresh before completion",409);
      const {evidence}=validateCompletion(x),now=iso();
      const completed=await db.batch([
        db.prepare("UPDATE operations_tasks SET status='done',completed_by=?,completion_evidence=?,completed_at=?,revision=revision+1 WHERE id=? AND status='open' AND revision=?")
          .bind(identity.email,evidence,now,task.id,task.revision),
        db.prepare("INSERT OR IGNORE INTO operations_audit(subject_id,actor,action,details,revision,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM operations_tasks WHERE id=? AND status='done' AND revision=? AND completed_by=? AND completion_evidence=?)")
          .bind(task.id,identity.email,"task_completed",evidence,task.revision+1,now,task.id,task.revision+1,identity.email,evidence)
      ]);
      if(completed.some(r=>r.meta?.changes!==1))return fail("Task changed; refresh before completion",409);
      return respond({id:task.id,status:"done",notice:"Recorded human task completion with documentary evidence."});
    }
    if(path===root+"/audit"&&method==="GET"){
      if(!identity.staff)return fail("Staff role required",403);
      const changes=await rows(db,"SELECT subject_id,actor,action,details,revision,created_at FROM operations_audit ORDER BY id DESC LIMIT 100");
      return respond({audit:changes});
    }
    return fail("Unknown operations endpoint",404);
  }catch(e){return actionError(e)}
}
