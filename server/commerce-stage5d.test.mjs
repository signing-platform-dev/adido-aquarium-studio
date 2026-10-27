import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {handle5DAdmin} from "./commerce-stage5d.mjs";
import {STAFF_HTML_V5D} from "./staff-page-stage5d.mjs";
import {
 validDay,validTicket,noticeText,validateCommsDraft,validateExternalDispatch,
 validateTask,operationsStats
} from "./commerce-stage5d-model.mjs";

const root="https://aquaform.example/api/commerce/admin/operations";
const ticket="AQ-123456789ABC",origin="https://aquaform.example";
const staff={email:"staff@example.invalid",staff:true,manufacturer:false,finance:false};
const maker={email:"maker@example.invalid",staff:false,manufacturer:true,finance:false};
const finance={email:"finance@example.invalid",staff:false,manufacturer:false,finance:true};
const sameOrigin=r=>r.headers.get("origin")===new URL(r.url).origin;
const deps={sameOrigin,parseJSON:async r=>r.json()};
function post(path,body,from=origin){return new Request(root+path,{method:"POST",
 headers:{"content-type":"application/json",origin:from},body:JSON.stringify(body)})}
const get=path=>new Request(root+path);
function setup(){
 const sql=new DatabaseSync(":memory:");
 for(const filename of ["0001_commerce.sql","0002_manufacturer_orders.sql",
   "0003_commission_ledger.sql","0004_operations.sql"])
    sql.exec(readFileSync(new URL("./migrations/"+filename,import.meta.url),"utf8"));
 sql.prepare(`INSERT INTO enquiries(ticket,token_hash,name,email,phone,location,note,design_json,
   consent_version,consent_at,status,quote_status,revision,created_at,updated_at)
   VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(ticket,"synthetic-hash","Test customer",
   "synthetic@example.invalid","0000000000","TEST CITY","STAGING ONLY","{}","test-only",
   "2026-10-26T00:00:00Z","new","none",0,"2026-10-26T00:00:00Z","2026-10-26T00:00:00Z");
 const db={
   prepare(query){
     let args=[];
     const statement=sql.prepare(query);
     const q={
       bind(...xs){args=xs;return q},
       first:async()=>statement.get(...args)??null,
       all:async()=>({results:statement.all(...args)}),
       run:async()=>q.sync(),
       sync(){const result=statement.run(...args);return {meta:{changes:result.changes}}}
     };return q;
   },
   async batch(parts){
     sql.exec("BEGIN IMMEDIATE");
     try{
       const items=parts.map(s=>s.sync());
       sql.exec("COMMIT");
       return items;
     }catch(e){sql.exec("ROLLBACK");throw e}
   }
 };
 return {sql,db,env:{DB:db,BUSINESS_APPROVED:"true",ENABLE_OPERATIONS_WRITES:"true"}};
}
const call=(r,env,who=staff)=>handle5DAdmin(r,env,who,deps);
test("Stage 5D safe templates, date validation and aggregate maths",()=>{
 assert.equal(validTicket(ticket),true);
 assert.equal(validTicket("AQ-INVALID"),false);
 assert.equal(validDay("2028-02-29"),true);
 assert.equal(validDay("2027-02-29"),false);
 assert.match(noticeText("enquiry_ack",ticket),/not a confirmed order/);
 assert.doesNotMatch(noticeText("enquiry_ack",ticket),/@/);
 assert.throws(()=>validateCommsDraft({ticket,template:"quote_available",channel:"email",sourceRevision:0},{status:"new",revision:0}),/does not support/);
 assert.throws(()=>validateCommsDraft({ticket,template:"enquiry_ack",channel:"email",sourceRevision:1},{status:"new",revision:0}),/changed/);
 assert.throws(()=>validateExternalDispatch({reference:"fake",confirmExternalDelivery:true}),/documentary/);
 assert.throws(()=>validateTask({kind:"marketing_spam",assignee:"staff",dueDate:"2026-11-01",details:"spam"}),/supported/);
 assert.deepEqual(operationsStats([{status:"new",n:2},{status:"ready",n:1}],1,0).openEnquiries,3);
});
test("protected analytics and manual outbox never send to third parties",async()=>{
 const {sql,env}=setup();
 try{
   assert.equal((await call(get("/summary"),env,null)).status,403);
   assert.equal((await call(get("/summary"),env,{email:"stranger"})).status,403);
   const initial=await call(get("/summary"),env);
   assert.equal(initial.status,200);
   const overview=await initial.json();
   assert.equal(overview.statuses.new,1);
   assert.equal(overview.openEnquiries,1);
   assert.equal(overview.outboundDeliveryEnabled,false);
   assert.equal(overview.monthlyEnquiryCounts[0].month,"2026-10");
   const blocked=await call(post("/communications",{ticket,template:"enquiry_ack",channel:"email",sourceRevision:0}),
       {...env,ENABLE_OPERATIONS_WRITES:"false"});
   assert.equal(blocked.status,503);
   const crossSite=await call(post("/communications",{ticket},"https://wrong.example"),env);
   assert.equal(crossSite.status,403);
   const composed=await call(post("/communications",{
      ticket,template:"enquiry_ack",channel:"email",sourceRevision:0
   }),env);
   assert.equal(composed.status,201);
   const draft=await composed.json();
   assert.equal(draft.status,"draft");
   assert.match(draft.preview,/no?t a confirmed order/i);
   assert.equal(sql.prepare("SELECT status FROM communication_records WHERE id=?").get(draft.id).status,"draft");
   assert.equal((await call(post("/communications",{
     ticket,template:"enquiry_ack",channel:"email",sourceRevision:0
   }),env)).status,409);
   const preview=await call(get("/communications/"+draft.id+"/preview"),env);
   assert.equal((await preview.json()).status,"draft");
   assert.equal((await call(post("/communications/"+draft.id+"/record",{
     revision:0,reference:"",confirmExternalDelivery:true
   }),env)).status,422);
   const recorded=await call(post("/communications/"+draft.id+"/record",{
     revision:0,reference:"MANUAL-EMAIL-TEST-001",confirmExternalDelivery:true
   }),env);
   assert.equal(recorded.status,200);
   assert.equal((await recorded.json()).status,"recorded_sent");
   assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM operations_audit WHERE subject_id=?").get(draft.id).n,2);
   assert.equal((await call(post("/communications/"+draft.id+"/record",{
     revision:0,reference:"MANUAL-EMAIL-TEST-001",confirmExternalDelivery:true
   }),env)).status,409);
   const makerRead=await call(get("/communications"),env,maker);
   assert.equal((await makerRead.json()).communications.length,0);
   assert.equal((await call(get("/summary"),env)).status,200);
   const final=await (await call(get("/summary"),env)).json();
   assert.equal(final.recordedExternalCommunications,1);
 }finally{sql.close()}
});
test("role-specific follow-ups, overdue counts, evidence and optimistic revision",async()=>{
 const {sql,env}=setup();
 try{
   const taskInput={ticket,kind:"review_enquiry",assignee:"manufacturer",
     dueDate:"2026-10-25",details:"Review the example design against actual materials"};
   assert.equal((await call(post("/tasks",taskInput),env,maker)).status,403);
   const response=await call(post("/tasks",taskInput),env);
   assert.equal(response.status,201);
   const created=await response.json();
   const state=await (await call(get("/summary"),env)).json();
   assert.equal(state.overdueTasks>=1,true);
   assert.equal(state.openTasks,1);
   assert.equal((await call(post("/tasks",taskInput),env)).status,409);
   const financeList=await (await call(get("/tasks"),env,finance)).json();
   assert.equal(financeList.tasks.length,0);
   const makerTasks=await (await call(get("/tasks"),env,maker)).json();
   assert.equal(makerTasks.tasks.length,1);
   assert.equal((await call(post("/tasks/"+created.id+"/complete",{
     revision:0,evidence:"Manufacturer checked plant design",confirmComplete:true
   }),env,finance)).status,403);
   assert.equal((await call(post("/tasks/"+created.id+"/complete",{
     revision:0,evidence:"Manufacturer checked plant design",confirmComplete:true
   }),env,maker)).status,200);
   assert.equal((await call(post("/tasks/"+created.id+"/complete",{
     revision:0,evidence:"Manufacturer checked plant design",confirmComplete:true
   }),env,maker)).status,409);
   assert.equal(sql.prepare("SELECT completed_by FROM operations_tasks WHERE id=?").get(created.id).completed_by,maker.email);
   const summary=await (await call(get("/summary"),env)).json();
   assert.equal(summary.overdueTasks,0);
   assert.equal(summary.openTasks,0);
 }finally{sql.close()}
});
test("private Stage 5D dashboard contains operational actions and valid inline JavaScript",()=>{
 assert.match(STAFF_HTML_V5D,/id="dMetrics"/);
 assert.match(STAFF_HTML_V5D,/id="dDraftForm"/);
 assert.match(STAFF_HTML_V5D,/id="dTaskCloseForm"/);
 assert.match(STAFF_HTML_V5D,/id="cAgreementForm"/);
 assert.match(STAFF_HTML_V5D,/id="bCatalogForm"/);
 const inline=STAFF_HTML_V5D.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(inline);
 assert.doesNotThrow(()=>new Function(inline));
});


test("stage34 refuses to record manual deliveries against stale enquiry versions",async()=>{
 const {sql,env}=setup();
 try{
   const drafted=await call(post("/communications",{
     ticket,template:"enquiry_ack",channel:"email",sourceRevision:0
   }),env);
   assert.equal(drafted.status,201);
   const record=await drafted.json();
   sql.prepare("UPDATE enquiries SET revision=revision+1,status='reviewing' WHERE ticket=?").run(ticket);
   const rejected=await call(post("/communications/"+record.id+"/record",{
     revision:0,reference:"SYNTHETIC-STALE-DELIVERY",confirmExternalDelivery:true
   }),env);
   assert.equal(rejected.status,409);
   assert.equal(sql.prepare("SELECT status FROM communication_records WHERE id=?").get(record.id).status,"draft");
   assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM operations_audit WHERE subject_id=?").get(record.id).n,1);
 }finally{sql.close()}
});
