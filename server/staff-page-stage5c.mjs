import {STAFF_HTML_V5B} from "./staff-page-stage5b.mjs";
/** Finance and manufacturer only. All operations require separately enabled server gates. */
const pane=`
<section class="card" id="stage5c" aria-label="Finance reconciliation" hidden>
  <h2>Stage 5C · Contract-based commission ledger</h2>
  <p class="muted">Internal documentary reconciliation only. No contract terms, rates, payments, earnings or commissions are invented or automatically transferred.</p>
  <p id="cAvailability" role="status" class="muted"></p>
  <button id="cReload" type="button">Refresh finance records</button>
  <div id="cBalance" class="cBalance" aria-live="polite"></div>
  <div id="cReconcile" class="cItem" role="status" aria-live="polite">Reconciliation evidence pending.</div>
  <div class="grid">
    <div>
      <h3>Written agreements</h3><div id="cAgreements" class="rows"></div>
      <form id="cAgreementForm" hidden>
        <h4>Register actual written commission terms (finance)</h4>
        <label>Signed agreement reference<input name="reference" minlength="4" maxlength="56" required></label>
        <label>Manufacturer partner<input name="partner" minlength="3" maxlength="120" required></label>
        <label>Agreed commission percentage (%)<input name="ratePercent" inputmode="decimal" placeholder="Enter signed rate, e.g. 12.50" required></label>
        <label>Contract starts<input type="date" name="effectiveFrom" required></label>
        <label>Contract ends (optional)<input type="date" name="effectiveTo"></label>
        <label>Adido-side written evidence<input name="ownerEvidence" minlength="8" maxlength="200" required></label>
        <p class="muted">Basis supported: gross manufacturer-verified GHS customer receipts. Confirm this wording matches the signed agreement; otherwise do not submit.</p>
        <button type="submit">Register unsigned manufacturer draft</button>
      </form>
      <form id="cActivateForm" hidden>
        <h4>Manufacturer's independent sign-off</h4>
        <label>Pending contract reference<input name="reference" maxlength="56" required></label>
        <label>Manufacturer's signed evidence<input name="manufacturerEvidence" minlength="8" maxlength="200" required></label>
        <label><input type="checkbox" style="width:auto;min-height:auto" name="confirmSignedTerms" required> I have verified and signed the written commission terms</label>
        <button type="submit">Activate agreed terms</button>
      </form>
    </div>
    <div>
      <h3>Payment evidence and settlement</h3>
      <div id="cEvents" class="rows"></div>
      <form id="cEventForm" hidden>
        <h4>Record external customer payment / refund evidence (finance)</h4>
        <label>Accepted AQUAFORM ticket<input name="ticket" maxlength="45" placeholder="AQ-..." required></label>
        <label>Cash movement<select name="kind"><option value="receipt">Customer receipt</option><option value="refund">Refund / reversal</option></select></label>
        <label>GHS amount<input name="amount" inputmode="decimal" placeholder="0.00" required></label>
        <label>Unique external bank / payment reference<input name="reference" minlength="8" maxlength="120" required></label>
        <label>Documentary record reference<input name="proof" minlength="8" maxlength="240" required></label>
        <label>Original verified receipt ID (required for refund)<input name="originalEvent" maxlength="56"></label>
        <button type="submit">Submit evidence for manufacturer verification</button>
      </form>
      <form id="cVerifyForm" hidden>
        <h4>Manufacturer independently verifies actual cash movement</h4>
        <label>Pending payment event ID<input name="eventId" maxlength="36" required></label>
        <label>Manufacturer bank-evidence reference<input name="manufacturerEvidence" minlength="8" maxlength="240" required></label>
        <label><input type="checkbox" style="width:auto;min-height:auto" name="confirmBankRecord" required> I checked the actual cash-movement record</label>
        <button type="submit">Verify event and calculate agreed commission</button>
      </form>
    </div>
  </div>
  <h3>Ledger and external payouts</h3>
  <div id="cLedger" class="rows"></div>
  <div id="cPayouts" class="rows"></div>
  <div class="grid">
    <form id="cPayoutForm" hidden>
      <h4>Record an external commission transfer (finance)</h4>
      <label>Unique external payment reference<input name="reference" minlength="8" maxlength="120" required></label>
      <label>GHS amount sent outside AQUAFORM<input name="amount" inputmode="decimal" required></label>
      <label>Evidence from actual external transfer<input name="proof" minlength="8" maxlength="240" required></label>
      <button type="submit">Record transfer for counterparty verification</button>
    </form>
    <form id="cConfirmForm" hidden>
      <h4>Counterparty confirms payout evidence</h4>
      <label>Pending payout ID<input name="payoutId" maxlength="36" required></label>
      <label>Independent proof reference<input name="manufacturerEvidence" minlength="8" maxlength="240" required></label>
      <label><input type="checkbox" name="confirmBankRecord" style="width:auto;min-height:auto" required> Bank record checked independently</label>
      <button type="submit">Confirm external payout record</button>
    </form>
  </div>
  <p class="muted">All displayed amounts are internally documented, not independently certified bank balances. Invoices, tax treatment, actual contracts and accounting reconciliation still require human review.</p>
</section>
<style>
#stage5c[hidden]{display:none!important}#stage5c{margin-top:22px}#stage5c .grid{gap:22px}
#stage5c .cBalance{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
#stage5c .cBalance span{display:block;flex:1;min-width:155px;padding:15px;border:1px solid #b6d4c0;background:#edf6ee;border-radius:10px;color:#12452f;font-weight:750}
#stage5c .rows{margin:9px 0 19px;gap:7px}#stage5c .cItem{font-size:12px;overflow-wrap:anywhere;padding:10px 12px;border:1px solid #cedcd0;border-radius:8px;background:#f6f9f5}
#stage5c form{border-top:1px solid #d4e2d6;padding-top:12px;margin-top:14px}
#stage5c form[hidden]{display:none!important}#stage5c h4{font-size:13px;color:#245b45}
@media(max-width:800px){#stage5c .grid{grid-template-columns:1fr}}
</style>`;
const script=`
const c5=id=>document.getElementById(id);
const cMoney=minor=>new Intl.NumberFormat("en-GH",{style:"currency",currency:"GHS"}).format(minor/100);
function cParseAmount(value){
 const s=String(value||"").trim();if(!/^\\d{1,8}(?:\\.\\d{1,2})?$/.test(s))throw Error("Enter a valid positive GHS amount with at most two decimals");
 const [whole,fraction=""]=s.split(".");const amount=Number(whole)*100+Number((fraction+"00").slice(0,2));
 if(amount<=0)throw Error("Payment amount must be positive");return amount;
}
function cParseBps(value){
 const s=String(value||"").trim();if(!/^\\d{1,3}(?:\\.\\d{1,2})?$/.test(s))throw Error("Enter the exact signed percentage, max 2 decimals");
 const [whole,fraction=""]=s.split(".");const bps=Number(whole)*100+Number((fraction+"00").slice(0,2));
 if(bps<1||bps>10000)throw Error("A signed percentage between 0.01 and 100 is required");
 return bps;
}
async function cApi(path,body){return api("/api/commerce/admin/commissions"+path,body===undefined?undefined:{
 method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)
});}
function cRows(element,rows,format){
 const root=c5(element);root.replaceChildren();
 if(!rows.length){root.textContent="No verified entries yet.";return}
 for(const row of rows){
  const p=document.createElement("div");p.className="cItem";p.textContent=format(row);root.append(p);
 }
}
async function cReload(){
 if(!role||(!role.finance&&!role.manufacturer))return;
 const [balance,agreements,events,ledger,payouts,reconciliation]=await Promise.all([
   cApi("/summary"),cApi("/agreements"),cApi("/events"),cApi("/ledger"),
   cApi("/payouts"),cApi("/reconciliation")
 ]);
 c5("cReconcile").textContent=
   (reconciliation.internallyReconciled?"Internal ledger counts match. ":
     "Internal ledger review needed. ")+
   "Pending receipt/refund evidence: "+reconciliation.pendingEvidenceCount+
   "; unmatched evidence or ledger entries: "+reconciliation.unmatchedLedgerCount+
   "; pending payout evidence: "+reconciliation.pendingPayoutCount+
   "; recovery deficit: "+cMoney(reconciliation.deficitMinor)+
   ". This does NOT confirm bank settlement, contractual entitlement or tax treatment.";
 const b=c5("cBalance");b.replaceChildren();
 for(const [name,amount] of [["Commission accrued",balance.earnedMinor],["Verified payout",balance.paidMinor],
   ["Payouts awaiting confirmation",balance.reservedMinor],["Unpaid balance",balance.balanceMinor],
   ["Potential recovery deficit",balance.deficitMinor]]){
   const e=document.createElement("span");e.textContent=name+": "+cMoney(amount);b.append(e);
 }
 cRows("cAgreements",agreements.agreements,row=>row.reference+" · "+row.partner+
   " · "+(row.rate_bps/100).toFixed(2)+"% · "+row.status+
   " · "+row.basis+" · from "+row.effective_from);
 cRows("cEvents",events.events,row=>row.event_id+" · "+row.ticket+" · "+row.kind+
   " · "+cMoney(row.amount_minor)+" · "+row.status+" · "+row.external_reference);
 cRows("cLedger",ledger.ledger,row=>row.ticket+" · "+row.event_id+
   " · "+cMoney(row.commission_minor)+" · "+(row.rate_bps/100).toFixed(2)+"%");
 cRows("cPayouts",payouts.payouts,row=>row.payout_id+" · "+cMoney(row.amount_minor)+
   " · "+row.status+" · "+row.reference);
 c5("cAvailability").textContent="Read-only ledger view. Writes require two separate security approvals and independently documented contractual/bank evidence.";
}
function cPostForm(id,build,endpoint){
 c5(id).addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.target;const data=new FormData(form);
  try{
   const {suffix,payload}=build(data);
   await cApi(endpoint+suffix,payload);
   message("Documentary entry recorded. Check the audit trail and role approvals.");
   form.reset();await cReload();
  }catch(e){message(e.message,true)}
 });
}
function cInit(){
 if(!role||(!role.finance&&!role.manufacturer))return;
 c5("stage5c").hidden=false;
 c5("cAgreementForm").hidden=!role.finance;
 c5("cActivateForm").hidden=!role.manufacturer;
 c5("cEventForm").hidden=!role.finance;
 c5("cVerifyForm").hidden=!role.manufacturer;
 c5("cPayoutForm").hidden=!role.finance;
 c5("cConfirmForm").hidden=!role.manufacturer;
 cReload().catch(e=>message(e.message,true));
}
c5("cReload").addEventListener("click",()=>cReload().catch(e=>message(e.message,true)));
cPostForm("cAgreementForm",d=>({suffix:"/agreements",payload:{
 reference:d.get("reference"),partner:d.get("partner"),rateBps:cParseBps(d.get("ratePercent")),
 basis:"gross_verified_receipts",effectiveFrom:d.get("effectiveFrom"),effectiveTo:d.get("effectiveTo"),
 ownerEvidence:d.get("ownerEvidence")
}}),"");
cPostForm("cActivateForm",d=>({suffix:"/agreements/"+encodeURIComponent(d.get("reference"))+"/activate",
 payload:{manufacturerEvidence:d.get("manufacturerEvidence"),confirmSignedTerms:d.has("confirmSignedTerms")}}),"");
cPostForm("cEventForm",d=>({suffix:"/events",payload:{
 ticket:String(d.get("ticket")).trim().toUpperCase(),kind:d.get("kind"),amountMinor:cParseAmount(d.get("amount")),
 reference:d.get("reference"),proof:d.get("proof"),originalEvent:d.get("originalEvent")
}}),"");
cPostForm("cVerifyForm",d=>({suffix:"/events/"+encodeURIComponent(d.get("eventId"))+"/verify",
 payload:{manufacturerEvidence:d.get("manufacturerEvidence"),confirmBankRecord:d.has("confirmBankRecord")}}),"");
cPostForm("cPayoutForm",d=>({suffix:"/payouts",payload:{
 reference:d.get("reference"),proof:d.get("proof"),amountMinor:cParseAmount(d.get("amount"))
}}),"");
cPostForm("cConfirmForm",d=>({suffix:"/payouts/"+encodeURIComponent(d.get("payoutId"))+"/confirm",
 payload:{manufacturerEvidence:d.get("manufacturerEvidence"),confirmBankRecord:d.has("confirmBankRecord")}}),"");
const cPrevReload=reload;
reload=async()=>{await cPrevReload();if(role)await cReload()};
const cDetect=setInterval(()=>{if(role){clearInterval(cDetect);cInit()}},80);
setTimeout(()=>clearInterval(cDetect),15000);
`;
export const STAFF_HTML_V5C=STAFF_HTML_V5B.replace("</main><script>",pane+"</main><script>")
  .replace("</script></body></html>",script+"</script></body></html>");
