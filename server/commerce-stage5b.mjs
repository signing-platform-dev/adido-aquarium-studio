import {
  validateCatalogueDraft,validateCatalogueApproval,validateDispatch,
  validateCustomerDecision,validateMilestone,publicQuotePayload
} from "./commerce-stage5b-model.mjs";
import {calendarExpiry,quoteDecisionWindow,distinctQuoteApprover} from "./quote-lifecycle-stage33.mjs";
const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  "content-type":"application/json; charset=utf-8","cache-control":"no-store",
  "x-content-type-options":"nosniff","referrer-policy":"no-referrer"
}});
const fail=(message,status=400)=>respond({error:message},status);
const now=()=>new Date().toISOString();
const ticketValid=x=>typeof x==="string"&&/^[A-Z0-9-]{6,45}$/.test(x);
async function hash(value){
  const data=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return [...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
const rowFor=(db,ticket)=>db.prepare("SELECT ticket,revision,status,quote_status,quote_json,approved_by FROM enquiries WHERE ticket=?").bind(ticket).first();
async function audit(db,ticket,actor,action,details){
  return db.prepare("INSERT INTO audit_log(ticket,actor,action,details,created_at) VALUES(?,?,?,?,?)")
    .bind(ticket,actor,action,details,now());
}
const reservedError=e=>/UNIQUE constraint|SQLITE_CONSTRAINT/i.test(String(e))?"Already recorded; refresh and review.":null;

export async function handle5BAdmin(request,env,identity,deps){
  const path=new URL(request.url).pathname;
  const isCatalogue=path==="/api/commerce/admin/catalogue";
  const approval=path.match(/^\/api\/commerce\/admin\/catalogue\/([A-Z0-9-]{4,40})\/approve$/);
  const caseRoute=path.match(/^\/api\/commerce\/admin\/requests\/([A-Z0-9-]{6,45})\/(issue|milestones|decision)$/);
  if(!isCatalogue&&!approval&&!caseRoute)return null;
  if(!identity)return fail("Authenticated staff access required",401);
  if(!env.DB)return fail("Database not configured",503);
  if(request.method!=="GET" &&
    (env.BUSINESS_APPROVED!=="true" || env.ENABLE_OPERATIONS_WRITES!=="true"))
    return fail("Private manufacturer and quotation changes are not yet authorised",503);
  const db=env.DB;
  try{
    if(isCatalogue){
      if(request.method==="GET"){
        const results=await db.prepare("SELECT sku,name,family,description,specification,approval_status,manufacturer_approved_by,manufacturer_evidence,approved_at,created_at FROM catalogue_products ORDER BY created_at DESC LIMIT 100").all();
        return respond({products:results.results});
      }
      if(request.method!=="POST")return fail("Method not supported",405);
      if(!identity.manufacturer)return fail("Manufacturer role required",403);
      if(!deps.sameOrigin(request))return fail("Same-origin staff writes required",403);
      const input=validateCatalogueDraft(await deps.parseJSON(request,5500)),stamp=now();
      await db.prepare("INSERT INTO catalogue_products(sku,name,family,description,specification,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)")
        .bind(input.sku,input.name,input.family,input.description,input.specification,identity.email,stamp,stamp).run();
      return respond({sku:input.sku,approvalStatus:"draft",note:"Unapproved catalogue draft; not publicly offered."},201);
    }
    if(approval){
      if(request.method!=="POST")return fail("Method not supported",405);
      if(!identity.manufacturer)return fail("Manufacturer role required",403);
      if(!deps.sameOrigin(request))return fail("Same-origin staff writes required",403);
      const {evidence}=validateCatalogueApproval(await deps.parseJSON(request,2500));
      const result=await db.prepare("UPDATE catalogue_products SET approval_status='approved',manufacturer_approved_by=?,manufacturer_evidence=?,approved_at=?,updated_at=? WHERE sku=? AND approval_status='draft'")
        .bind(identity.email,evidence,now(),now(),approval[1]).run();
      if(result.meta?.changes!==1)return fail("Catalogue item absent or already finalised",409);
      return respond({sku:approval[1],approvalStatus:"approved",note:"Manufacturer verified; not yet automatically published."});
    }
    const [,ticket,op]=caseRoute;
    const row=await rowFor(db,ticket);
    if(!row)return fail("Unknown enquiry",404);
    if(op==="decision"){
      if(request.method!=="GET")return fail("Method not supported",405);
      const record=await db.prepare("SELECT decision,recorded_at,quote_hash FROM customer_decisions WHERE ticket=?").bind(ticket).first();
      return respond({decision:record??null});
    }
    if(op==="milestones"&&request.method==="GET"){
      const rows=await db.prepare("SELECT stage,evidence,recorded_by,recorded_at FROM production_milestones WHERE ticket=? ORDER BY id").bind(ticket).all();
      return respond({milestones:rows.results});
    }
    if(request.method!=="POST")return fail("Method not supported",405);
    if(!identity.staff)return fail("Staff role required",403);
    if(!deps.sameOrigin(request))return fail("Same-origin staff writes required",403);
    const input=await deps.parseJSON(request,3600);
    if(!Number.isInteger(input.revision)||input.revision!==row.revision)
      return fail("Stale enquiry revision; refresh before recording",409);
    if(op==="issue"){
      if(row.status!=="reviewing"||row.quote_status!=="approved"||!row.quote_json)
        return fail("A manufacturer-approved quotation in review is required",422);
      if(!distinctQuoteApprover(row.approved_by,identity.email))
        return fail("A different authorised staff member must record manufacturer-approved quotation delivery",403);
      const {channel,reference}=validateDispatch(input);
      const preparedQuote=publicQuotePayload(row.quote_json);
      if(!calendarExpiry(preparedQuote.validUntil)||calendarExpiry(preparedQuote.validUntil).expired)
        return fail("Manufacturer quotation expired; prepare a new approved quotation before delivery",410);
      const digest=await hash(row.quote_json),stamp=now();
      // Conditional UPDATE first, then gated insert and audit inside one SQLite/D1 transaction.
      // An unsuccessful revision update cannot create an orphaned delivery record.
      const statements=[
        db.prepare("UPDATE enquiries SET status='quoted',revision=revision+1,updated_at=? WHERE ticket=? AND revision=? AND status='reviewing' AND quote_status='approved'")
          .bind(stamp,ticket,row.revision),
        db.prepare("INSERT INTO quote_deliveries(ticket,quote_hash,channel,external_reference,recorded_by,recorded_at) SELECT ticket,?,?,?,?,? FROM enquiries WHERE ticket=? AND revision=? AND status='quoted'")
          .bind(digest,channel,reference,identity.email,stamp,ticket,row.revision+1),
        db.prepare("INSERT INTO audit_log(ticket,actor,action,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM quote_deliveries WHERE ticket=? AND quote_hash=?)")
          .bind(ticket,identity.email,"quote_issued_external",channel+"; "+reference,stamp,ticket,digest)
      ];
      const result=await db.batch(statements);
      if(result[0].meta?.changes!==1||result[1].meta?.changes!==1)
        return fail("Enquiry changed while recording quotation issue",409);
      return respond({status:"quoted",revision:row.revision+1,quoteHash:digest,
        warning:"External delivery recorded as evidence, not performed by this application."});
    }
    if(op==="milestones"){
      if(!["accepted","in_production","ready","completed"].includes(row.status))
        return fail("Customer acceptance must be reviewed before manufacturing milestones",422);
      const previous=await db.prepare("SELECT stage FROM production_milestones WHERE ticket=? ORDER BY id DESC LIMIT 1").bind(ticket).first();
      const {stage,evidence}=validateMilestone(input,previous?.stage??null);
      const stamp=now();
      const result=await db.batch([
        db.prepare("UPDATE enquiries SET revision=revision+1,updated_at=? WHERE ticket=? AND revision=? AND status IN ('accepted','in_production','ready','completed')")
          .bind(stamp,ticket,row.revision),
        db.prepare("INSERT INTO production_milestones(ticket,stage,evidence,recorded_by,recorded_at) SELECT ticket,?,?,?,? FROM enquiries WHERE ticket=? AND revision=?")
          .bind(stage,evidence,identity.email,stamp,ticket,row.revision+1),
        db.prepare("INSERT INTO audit_log(ticket,actor,action,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM production_milestones WHERE ticket=? AND stage=?)")
          .bind(ticket,identity.email,"milestone:"+stage,evidence,stamp,ticket,stage)
      ]);
      if(result[0].meta?.changes!==1||result[1].meta?.changes!==1)
        return fail("Milestone changed; refresh before retry",409);
      return respond({stage,revision:row.revision+1,note:"Recorded evidence is not independent verification of manufacturing completion."},201);
    }
    return fail("Unknown manufacturer operation",404);
  }catch(error){
    if(error instanceof SyntaxError)return fail("Invalid JSON request",400);
    const collision=reservedError(error);
    if(collision)return fail(collision,409);
    if(/required|Invalid|Unknown|milestone|quotation|Catalogue|Record|JSON request|Request body/.test(String(error.message)))
      return fail(error.message,422);
    console.error("Stage5B admin failed",String(error));
    return fail("Manufacturer operation unavailable",503);
  }
}
export async function handle5BPublic(request,env,deps){
  const path=new URL(request.url).pathname;
  if(path!=="/api/commerce/customer/quote"&&path!=="/api/commerce/customer/decision")return null;
  if(request.method!=="POST")return fail("Method not supported",405);
  if(env.ENABLE_CUSTOMER_QUOTE_PORTAL!=="true" || env.BUSINESS_APPROVED!=="true")
    return fail("Customer quotation portal is not yet open",503);
  if(!env.DB)return fail("Quote tracking unavailable",503);
  if(!deps.sameOrigin(request))return fail("Cross-origin access denied",403);
  try{
    const x=await deps.parseJSON(request,2000),ticket=x.ticket,secret=x.secret;
    if(!ticketValid(ticket)||typeof secret!=="string"||!/^[0-9a-f]{64}$/.test(secret))
      return fail("Quote access credentials not recognised",404);
    const secretHash=await hash(secret);
    const row=await env.DB.prepare("SELECT e.ticket,e.status,e.quote_status,e.quote_json,d.quote_hash,d.recorded_at FROM enquiries e INNER JOIN quote_deliveries d ON e.ticket=d.ticket WHERE e.ticket=? AND e.token_hash=?")
      .bind(ticket,secretHash).first();
    // A quote is only visible with the original private receipt *after* manual external issue.
    if(!row||row.quote_status!=="approved"||!row.quote_json||row.status==="closed")
      return fail("Quote access credentials not recognised",404);
    const actualHash=await hash(row.quote_json);
    if(actualHash!==row.quote_hash)return fail("Quotation revision mismatch; request a new reviewed quotation",409);
    const quote=publicQuotePayload(row.quote_json);
    const existing=await env.DB.prepare("SELECT decision,recorded_at FROM customer_decisions WHERE ticket=?").bind(ticket).first();
    const window=quoteDecisionWindow({
      status:row.status,quoteStatus:row.quote_status,
      validUntil:quote.validUntil,alreadyDecided:existing!==null,
      delivered:true
    });
    if(path==="/api/commerce/customer/quote"){
      return respond({ticket,quote,quoteHash:actualHash,issuedAt:row.recorded_at,
        window,decision:existing??null,notice:"Manufacturer quotation delivered externally; acceptance here is a request for staff confirmation, not a payment or binding online order."});
    }
    const {decision}=validateCustomerDecision(x);
    if(x.quoteHash!==actualHash)return fail("This is not the latest delivered quotation",409);
    if(existing)return fail("A response has already been recorded for this quotation",409);
    if(!window.canDecline)return fail("Quotation is not open for a response",409);
    if(decision==="accept"&&!window.canAccept)
      return fail("Quotation expired. Ask the manufacturer for a new quotation.",410);
    const stamp=now();
    await env.DB.prepare("INSERT INTO customer_decisions(ticket,quote_hash,decision,recorded_at) VALUES(?,?,?,?)")
      .bind(ticket,actualHash,decision,stamp).run();
    // No automatic status=accepted, no order, and no communications sent.
    // A designated staff member must still verify the customer and evidence.
    return respond({ticket,decision,recordedAt:stamp,
      note:"Decision recorded for staff verification. No payment, order or delivery has been authorised."},201);
  }catch(error){
    if(error instanceof SyntaxError)return fail("Invalid JSON",400);
    const collision=reservedError(error);
    if(collision)return fail("A response has already been recorded for this quote",409);
    if(/required|Invalid|Explicit|Quotation|expired/.test(String(error.message)))return fail(error.message,422);
    console.error("Stage5B quote tracking failed",String(error));
    return fail("Quote service unavailable",503);
  }
}
