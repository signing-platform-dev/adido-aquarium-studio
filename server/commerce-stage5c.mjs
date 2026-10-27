import {
 validateAgreement,validateManufacturerAgreement,validatePaymentProof,refundCommissionDelta,
 verifyPaymentEvidence,validatePayout,calcCommission,contractActiveAt
} from "./commerce-stage5c-model.mjs";
import {reconciliationSnapshot,verifiedLedgerMismatchCount} from "./reconciliation-stage35.mjs";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
  "content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff",
  "referrer-policy":"no-referrer","x-frame-options":"DENY"
}});
const fail=(reason,status=400)=>json({error:reason},status);
const stamp=()=>new Date().toISOString();
const today=()=>new Date().toISOString().slice(0,10);
const refValid=x=>typeof x==="string"&&/^[A-Z0-9][A-Z0-9-]{3,55}$/.test(x);
const uuidValid=x=>typeof x==="string"&&/^[0-9a-f-]{36}$/.test(x);
const hasOps=env=>env.BUSINESS_APPROVED==="true"&&env.ENABLE_COMMISSION_OPERATIONS==="true";
const duty=role=>Boolean(role&&(role.finance||role.manufacturer));
const query=(db,text,...args)=>db.prepare(text).bind(...args).first();
const list=(db,text,...args)=>db.prepare(text).bind(...args).all();
async function audit(db,reference,actor,action,details=""){
  return db.prepare("INSERT INTO commission_audit(reference,actor,action,details,created_at) VALUES(?,?,?,?,?)")
    .bind(reference,actor,action,details,stamp()).run();
}
async function position(db){
  const earned=await query(db,"SELECT COALESCE(SUM(commission_minor),0) AS n FROM commission_ledger");
  const paid=await query(db,"SELECT COALESCE(SUM(amount_minor),0) AS n FROM commission_payouts WHERE status='confirmed'");
  const pending=await query(db,"SELECT COALESCE(SUM(amount_minor),0) AS n FROM commission_payouts WHERE status='pending'");
  const earnedMinor=Number(earned.n),paidMinor=Number(paid.n),reservedMinor=Number(pending.n);
  return {currency:"GHS",earnedMinor,paidMinor,reservedMinor,
    balanceMinor:earnedMinor-paidMinor,availableMinor:Math.max(0,earnedMinor-paidMinor-reservedMinor),
    deficitMinor:Math.max(0,paidMinor-earnedMinor)};
}
function errorResponse(e){
  const msg=String(e?.message||e);
  if(/UNIQUE constraint|SQLITE_CONSTRAINT/.test(msg))return fail("Duplicate immutable reference or conflicting operation",409);
  if(/required|Invalid|unsupported|basis|rate|period|exceeds|Refund|contract|evidence|payment|payout|positive|milestone|amount|cash|reference|manufacturer/i.test(msg))
    return fail(msg,422);
  console.error("Stage5C operation failed",msg);return fail("Finance operation unavailable",503);
}
async function entry(db,actor,action,ref,details){
  await audit(db,ref,actor,action,details);
}
export async function handle5CAdmin(request,env,identity,deps){
 const path=new URL(request.url).pathname;
 const prefix="/api/commerce/admin/commissions";
 if(path!==prefix&&!path.startsWith(prefix+"/"))return null;
 if(!identity)return fail("Cloudflare Access identity required",401);
 if(!duty(identity))return fail("Finance/manufacturer role required",403);
 if(!env.DB)return fail("Finance database not configured",503);
 const db=env.DB,method=request.method;
 // No speculative rates or money movement even on internally exposed Workers.
 if(method!=="GET"){
   if(!hasOps(env))return fail("Financial operations are not authorised",503);
   if(!deps.sameOrigin(request))return fail("Same-origin finance writes required",403);
 }
 try{
  if(path===prefix+"/summary"&&method==="GET"){
    const state=await position(db);
    return json({...state,notice:"Documented internal ledger only. Values do not prove settlement, bank balances or earned contractual entitlement."});
  }
  if(path===prefix+"/reconciliation"&&method==="GET"){
    // Documented aggregate figures only; no customer PII or banking proof.
    const pos=await position(db);
    const pending=await query(db,"SELECT COUNT(*) AS n FROM verified_payment_events WHERE status='pending'");
    const missingLedger=await query(db,`SELECT COUNT(*) AS n FROM verified_payment_events p
      LEFT JOIN commission_ledger l ON l.event_id=p.event_id
      WHERE p.status='verified' AND l.event_id IS NULL`);
    const orphanLedger=await query(db,`SELECT COUNT(*) AS n FROM commission_ledger l
      LEFT JOIN verified_payment_events p ON p.event_id=l.event_id
      WHERE p.event_id IS NULL OR p.status!='verified'`);
    const pendingPayout=await query(db,"SELECT COUNT(*) AS n FROM commission_payouts WHERE status='pending'");
    return json(reconciliationSnapshot({
      earnedMinor:pos.earnedMinor,paidMinor:pos.paidMinor,
      reservedMinor:pos.reservedMinor,
      pendingEvidenceCount:Number(pending.n),
      unmatchedLedgerCount:verifiedLedgerMismatchCount(
        Number(missingLedger.n),Number(orphanLedger.n)),
      pendingPayoutCount:Number(pendingPayout.n)
    }));
  }
  if(path===prefix+"/agreements"){
    if(method==="GET"){
      const result=await list(db,"SELECT reference,partner,basis,rate_bps,effective_from,effective_to,status,owner_evidence,manufacturer_evidence,drafted_by,activated_by,created_at,activated_at FROM commission_agreements ORDER BY created_at DESC LIMIT 60");
      return json({agreements:result.results});
    }
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.finance)return fail("Finance role required to draft contract",403);
    const data=validateAgreement(await deps.parseJSON(request,3600)),created=stamp();
    await db.prepare("INSERT INTO commission_agreements(reference,partner,basis,rate_bps,effective_from,effective_to,owner_evidence,drafted_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(data.reference,data.partner,data.basis,data.rateBps,data.effectiveFrom,
        data.effectiveTo||null,data.ownerEvidence,identity.email,created).run();
    await entry(db,identity.email,"agreement_drafted",data.reference,"Evidence recorded; not signed by manufacturer");
    return json({reference:data.reference,status:"draft",notice:"No commission calculation or payout until separately approved contract and cash evidence."},201);
  }
  const activate=path.match(/^\/api\/commerce\/admin\/commissions\/agreements\/([A-Z0-9-]{4,56})\/activate$/);
  if(activate){
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.manufacturer)return fail("Manufacturer role required for written contract",403);
    const {manufacturerEvidence}=validateManufacturerAgreement(await deps.parseJSON(request,1800));
    const ref=activate[1],current=await query(db,"SELECT * FROM commission_agreements WHERE reference=?",ref);
    if(!current||current.status!=="draft")return fail("Contract not awaiting manufacturer approval",409);
    if(current.drafted_by===identity.email)return fail("Separate finance and manufacturer signatories required",403);
    if(!contractActiveAt({...current,status:"active"},today()))
      return fail("Contract must cover the current day before activation",422);
    const result=await db.prepare("UPDATE commission_agreements SET status='active',manufacturer_evidence=?,activated_by=?,activated_at=? WHERE reference=? AND status='draft'")
      .bind(manufacturerEvidence,identity.email,stamp(),ref).run();
    if(result.meta?.changes!==1)return fail("Contract activation conflict",409);
    await entry(db,identity.email,"agreement_activated",ref,"Manufacturer counterpart approval recorded");
    return json({reference:ref,status:"active",notice:"Internal rate is now configured, not a payment instruction."});
  }
  const retire=path.match(/^\/api\/commerce\/admin\/commissions\/agreements\/([A-Z0-9-]{4,56})\/retire$/);
  if(retire){
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.finance)return fail("Finance role required",403);
    const x=await deps.parseJSON(request,1500);
    if(typeof x.evidence!=="string"||x.evidence.trim().length<8)return fail("Contract retirement evidence required",422);
    const result=await db.prepare("UPDATE commission_agreements SET status='retired' WHERE reference=? AND status='active'")
      .bind(retire[1]).run();
    if(result.meta?.changes!==1)return fail("Contract not active",409);
    await entry(db,identity.email,"agreement_retired",retire[1],x.evidence.trim().slice(0,240));
    return json({reference:retire[1],status:"retired"});
  }
  if(path===prefix+"/events"){
    if(method==="GET"){
      const rows=await list(db,"SELECT event_id,ticket,agreement_reference,kind,amount_minor,original_event,external_reference,finance_proof,status,entered_by,recorded_at,verified_by,verified_at,manufacturer_evidence FROM verified_payment_events ORDER BY recorded_at DESC LIMIT 100");
      return json({events:rows.results});
    }
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.finance)return fail("Finance role required for bank records",403);
    const proof=validatePaymentProof(await deps.parseJSON(request,2800));
    const enquiry=await query(db,"SELECT e.ticket,e.status,e.quote_json,d.ticket AS issued FROM enquiries e LEFT JOIN quote_deliveries d ON d.ticket=e.ticket WHERE e.ticket=?",proof.ticket);
    const statusAllowed=proof.kind==="refund"?
      ["accepted","in_production","ready","completed","closed"]:
      ["accepted","in_production","ready","completed"];
    if(!enquiry||!statusAllowed.includes(enquiry.status)||!enquiry.issued)
      return fail("Documented accepted quotation (or historical refund after closure) required",422);
    let agreement;
    if(proof.kind==="receipt"){
      agreement=await query(db,"SELECT * FROM commission_agreements WHERE status='active'");
      if(!agreement||!contractActiveAt(agreement,today()))
        return fail("Effective signed commission agreement required",422);
      const totals=await query(db,"SELECT COALESCE(SUM(amount_minor),0) AS amount FROM verified_payment_events WHERE ticket=? AND kind='receipt'",proof.ticket);
      const quote=JSON.parse(enquiry.quote_json||"{}");
      if(!Number.isSafeInteger(quote.totalMinor)||totals.amount+proof.amountMinor>quote.totalMinor)
        return fail("Evidence of receipts exceeds issued quoted total; review amendment first",422);
    }else{
      const original=await query(db,"SELECT event_id,ticket,kind,amount_minor,status,agreement_reference FROM verified_payment_events WHERE event_id=?",proof.originalEvent);
      if(!original||original.kind!=="receipt"||original.status!=="verified"||original.ticket!==proof.ticket)
        return fail("Refund must reference a verified receipt on the same enquiry",422);
      // Refunds follow the exact historical written rate. Retiring or replacing a
      // contract cannot erase customer refunds or inflate/claw back at a new rate.
      agreement=await query(db,"SELECT * FROM commission_agreements WHERE reference=?",original.agreement_reference);
      if(!agreement||!["active","retired"].includes(agreement.status))
        return fail("Original signed agreement missing",422);
      const refunds=await query(db,"SELECT COALESCE(SUM(amount_minor),0) AS amount FROM verified_payment_events WHERE original_event=? AND kind='refund'",original.event_id);
      if(refunds.amount+proof.amountMinor>original.amount_minor)
        return fail("Refund evidence exceeds original verified receipt",422);
    }
    const eventId=crypto.randomUUID(),created=stamp();
    const cols="INSERT INTO verified_payment_events(event_id,ticket,agreement_reference,kind,amount_minor,original_event,external_reference,finance_proof,entered_by,recorded_at)";
    const gate=proof.kind==="receipt"?
      ` SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(
         SELECT 1 FROM enquiries e JOIN quote_deliveries d ON d.ticket=e.ticket
         WHERE e.ticket=? AND e.status IN ('accepted','in_production','ready','completed')
           AND CAST(json_extract(e.quote_json,'$.totalMinor') AS INTEGER)>=
             (SELECT COALESCE(SUM(amount_minor),0) FROM verified_payment_events
               WHERE ticket=? AND kind='receipt')+?)`:
      ` SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(
         SELECT 1 FROM verified_payment_events r
         WHERE r.event_id=? AND r.ticket=? AND r.kind='receipt' AND r.status='verified'
           AND r.amount_minor >=
             (SELECT COALESCE(SUM(amount_minor),0) FROM verified_payment_events
               WHERE original_event=? AND kind='refund')+?)`;
    // Re-evaluate the financial bound within the SQLite write operation.
    // A prior SELECT check alone is vulnerable to two simultaneous proofs.
    const extras=proof.kind==="receipt"?
      [proof.ticket,proof.ticket,proof.amountMinor]:
      [proof.originalEvent,proof.ticket,proof.originalEvent,proof.amountMinor];
    const saved=await db.prepare(cols+gate).bind(
      eventId,proof.ticket,agreement.reference,proof.kind,proof.amountMinor,
      proof.originalEvent,proof.reference,proof.proof,identity.email,created,...extras).run();
    if(saved.meta?.changes!==1)return fail("The documented balance changed. Refresh before recording financial evidence.",409);
    await entry(db,identity.email,"payment_evidence_entered",eventId,proof.kind+" evidence for "+proof.ticket);
    return json({eventId,status:"pending",kind:proof.kind,notice:"Unverified documentary evidence. No commission has accrued."},201);
  }
  const verify=path.match(/^\/api\/commerce\/admin\/commissions\/events\/([0-9a-f-]{36})\/verify$/);
  if(verify){
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.manufacturer)return fail("Manufacturer role required for cash evidence verification",403);
    const {manufacturerEvidence}=verifyPaymentEvidence(await deps.parseJSON(request,1300));
    const event=await query(db,"SELECT * FROM verified_payment_events WHERE event_id=?",verify[1]);
    if(!event||event.status!=="pending")return fail("Pending cash evidence not found",409);
    if(event.entered_by===identity.email)return fail("Independent finance and manufacturer verification required",403);
    const agreement=await query(db,"SELECT * FROM commission_agreements WHERE reference=?",event.agreement_reference);
    if(!agreement) return fail("Signed agreement missing",422);
    // Verify each documented cash movement exactly once; a refund is computed
    // against cumulative earlier verified refunds, with optimistic CAS on the
    // original receipt to prevent concurrent round-off races.
    let signed=calcCommission(event.amount_minor,agreement.rate_bps);
    let expectedVersion=null;
    if(event.kind==="refund"){
      const original=await query(db,"SELECT status,amount_minor,refund_version FROM verified_payment_events WHERE event_id=?",event.original_event);
      if(original?.status!=="verified")return fail("Original verified receipt required before refund",422);
      const previous=await query(db,"SELECT COALESCE(SUM(r.amount_minor),0) AS amount FROM verified_payment_events r JOIN commission_ledger l ON l.event_id=r.event_id WHERE r.original_event=? AND r.kind='refund' AND r.status='verified'",event.original_event);
      signed=refundCommissionDelta(Number(previous.amount),event.amount_minor,original.amount_minor,agreement.rate_bps);
      expectedVersion=original.refund_version;
    }
    const created=stamp(),statements=[];
    if(event.kind==="refund"){
      statements.push(db.prepare("UPDATE verified_payment_events SET refund_version=refund_version+1,last_refund_event=? WHERE event_id=? AND status='verified' AND refund_version=? AND EXISTS(SELECT 1 FROM verified_payment_events WHERE event_id=? AND status='pending')")
        .bind(event.event_id,event.original_event,expectedVersion,event.event_id));
    }
    const safeStatus=event.kind==="refund"?
      "UPDATE verified_payment_events SET status='verified',verified_by=?,manufacturer_evidence=?,verified_at=? WHERE event_id=? AND status='pending' AND EXISTS(SELECT 1 FROM verified_payment_events WHERE event_id=? AND refund_version=? AND last_refund_event=?)":
      "UPDATE verified_payment_events SET status='verified',verified_by=?,manufacturer_evidence=?,verified_at=? WHERE event_id=? AND status='pending'";
    const update=event.kind==="refund"?
      db.prepare(safeStatus).bind(identity.email,manufacturerEvidence,created,event.event_id,event.original_event,expectedVersion+1,event.event_id):
      db.prepare(safeStatus).bind(identity.email,manufacturerEvidence,created,event.event_id);
    statements.push(
      update,
      db.prepare("INSERT INTO commission_ledger(event_id,ticket,agreement_reference,rate_bps,commission_minor,created_at) SELECT event_id,ticket,agreement_reference,?,?,? FROM verified_payment_events WHERE event_id=? AND status='verified' AND NOT EXISTS (SELECT 1 FROM commission_ledger WHERE event_id=?)")
        .bind(agreement.rate_bps,signed,created,event.event_id,event.event_id),
      db.prepare("INSERT INTO commission_audit(reference,actor,action,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM commission_ledger WHERE event_id=?)")
        .bind(event.event_id,identity.email,"payment_verified_and_commission_recorded",manufacturerEvidence,created,event.event_id)
    );
    const results=await db.batch(statements);
    const needed=event.kind==="refund"?3:2;
    if(results.slice(0,needed).some(x=>x.meta?.changes!==1))
      return fail("Evidence already verified or refund revision changed; refresh",409);
    return json({eventId:event.event_id,verified:true,currency:"GHS",commissionMinor:signed,
      notice:"Documentary accrual only; no bank transfer or automatic payout."});
  }
  if(path===prefix+"/ledger"){
    if(method!=="GET")return fail("Unsupported method",405);
    const rows=await list(db,"SELECT event_id,ticket,agreement_reference,rate_bps,commission_minor,created_at FROM commission_ledger ORDER BY created_at DESC LIMIT 100");
    return json({ledger:rows.results,position:await position(db)});
  }
  if(path===prefix+"/payouts"){
    if(method==="GET"){
      const rows=await list(db,"SELECT payout_id,reference,amount_minor,status,proof,submitted_by,manufacturer_confirmed_by,manufacturer_evidence,submitted_at,confirmed_at FROM commission_payouts ORDER BY submitted_at DESC LIMIT 100");
      return json({payouts:rows.results,position:await position(db)});
    }
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.finance)return fail("Finance role required",403);
    const x=validatePayout(await deps.parseJSON(request,2800));
    const state=await position(db);
    if(x.amountMinor>state.availableMinor)return fail("Documented payout exceeds unreconciled earned commission",422);
    // Evidence of external transfer only. Conditional insert limits payouts in concurrent requests.
    const id=crypto.randomUUID(),created=stamp();
    const result=await db.prepare(`INSERT INTO commission_payouts(payout_id,reference,amount_minor,proof,submitted_by,submitted_at)
      SELECT ?,?,?,?,?,? WHERE ? <=
      (SELECT COALESCE(SUM(commission_minor),0) FROM commission_ledger) -
      (SELECT COALESCE(SUM(amount_minor),0) FROM commission_payouts)`)
      .bind(id,x.reference,x.amountMinor,x.proof,identity.email,created,x.amountMinor).run();
    if(result.meta?.changes!==1)return fail("Insufficient unreconciled commission balance",409);
    await entry(db,identity.email,"payout_evidence_entered",id,"External reference "+x.reference);
    return json({payoutId:id,status:"pending",notice:"Finance evidence recorded. No payment has been sent by this software."},201);
  }
  const payoutConfirm=path.match(/^\/api\/commerce\/admin\/commissions\/payouts\/([0-9a-f-]{36})\/confirm$/);
  if(payoutConfirm){
    if(method!=="POST")return fail("Unsupported method",405);
    if(!identity.manufacturer)return fail("Manufacturer role required for independent payout evidence",403);
    const {manufacturerEvidence}=verifyPaymentEvidence(await deps.parseJSON(request,1300));
    const payout=await query(db,"SELECT * FROM commission_payouts WHERE payout_id=?",payoutConfirm[1]);
    if(!payout||payout.status!=="pending")return fail("Pending payout record not found",409);
    if(payout.submitted_by===identity.email)return fail("Independent finance and manufacturer confirmation required",403);
    const result=await db.prepare("UPDATE commission_payouts SET status='confirmed',manufacturer_confirmed_by=?,manufacturer_evidence=?,confirmed_at=? WHERE payout_id=? AND status='pending'")
      .bind(identity.email,manufacturerEvidence,stamp(),payout.payout_id).run();
    if(result.meta?.changes!==1)return fail("Payout record changed",409);
    await entry(db,identity.email,"payout_evidence_confirmed",payout.payout_id,manufacturerEvidence);
    return json({payoutId:payout.payout_id,status:"confirmed",position:await position(db),
      notice:"Externally documented payment only; no transfer initiated."});
  }
  return fail("Unknown commission operation",404);
 }catch(e){return errorResponse(e)}
}
