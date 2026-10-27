/** Stage 5B private quotation reader: no browser storage, URLs or analytics contain the receipt. */
type QuoteLine={description:string;quantity:number;unitMinor:number;lineMinor:number};
type Quote={currency:string;items:QuoteLine[];totalMinor:number;deliveryMinor:number;installationMinor:number;
  taxMinor:number;validUntil:string;qualifications?:string;manufacturerReference?:string};
type QuoteWindow={issued:boolean;expired:boolean;canAccept:boolean;canDecline:boolean;canRespond:boolean;
  needsHumanVerification:boolean;paymentAvailable:boolean;bindingOnlineOrder:boolean;reason:string};
type Quoted={ticket:string;quote:Quote;quoteHash:string;issuedAt:string;
  window:QuoteWindow;decision?:{decision:string;recorded_at:string}|null;notice:string};
const money=(minor:number)=>new Intl.NumberFormat("en-GH",{style:"currency",currency:"GHS"})
  .format(minor/100);
async function post(path:string,payload:object,signal?:AbortSignal){
  const res=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},
    cache:"no-store",signal,body:JSON.stringify(payload)});
  const result=await res.json() as Record<string,unknown>;
  if(!res.ok)throw new Error(String(result.error||"Private quote unavailable"));
  return result;
}
export async function loadPrivateQuote(target:HTMLElement,ticket:string,secret:string,signal?:AbortSignal):Promise<void>{
  if(signal?.aborted)return;
  target.replaceChildren();
  const title=document.createElement("h3");title.textContent="Private quotation review";
  const notice=document.createElement("p");notice.className="commerce-quote-notice";
  const box=document.createElement("section");box.className="commerce-quote-result";box.append(title,notice);
  target.append(box);
  try{
    const data=await post("/api/commerce/customer/quote",{ticket,secret},signal) as unknown as Quoted;
    if(signal?.aborted)return;
    const quote=data.quote;
    notice.textContent="A manufacturer-reviewed quotation was recorded as delivered through an external channel. Review exact terms below. No payment is collected here.";
    const date=document.createElement("p");date.textContent="Quote expiry: "+quote.validUntil;
    const list=document.createElement("ul");list.className="commerce-quote-lines";
    for(const line of quote.items){
      const row=document.createElement("li");
      row.textContent=line.description+" · "+line.quantity+" × "+money(line.unitMinor)+" = "+money(line.lineMinor);
      list.append(row);
    }
    const total=document.createElement("strong");total.textContent="Quotation total: "+money(quote.totalMinor);
    const extra=document.createElement("p");
    extra.textContent="Delivery: "+money(quote.deliveryMinor)+" · Installation: "+money(quote.installationMinor)+
      " · Explicit tax amount: "+money(quote.taxMinor);
    box.append(date,list,extra,total);
    if(quote.qualifications){
      const constraints=document.createElement("p");constraints.textContent="Manufacturer qualifications: "+quote.qualifications;box.append(constraints);
    }
    const advisory=document.createElement("p");advisory.className="commerce-quote-notice";
    advisory.textContent="This acknowledgement is only a request for staff verification. It is not a signed contract, final order, guarantee or payment.";
    box.append(advisory);
    if(data.decision){
      const current=document.createElement("p");
      current.textContent="Your earlier response: "+data.decision.decision+
        ". No additional response can be recorded for this quotation.";
      box.append(current);return;
    }
    // Older/unreviewed API responses must not make a quote appear actionable.
    if(!data.window||data.window.issued!==true||
       data.window.paymentAvailable!==false||
       data.window.bindingOnlineOrder!==false||
       !data.window.canRespond){
      const locked=document.createElement("p");
      locked.className="commerce-quote-notice";
      locked.textContent="This quotation cannot accept a new response. Please contact the manufacturer through your existing verified channel.";
      box.append(locked);return;
    }
    if(data.window.expired){
      const expired=document.createElement("p");
      expired.className="commerce-quote-notice";
      expired.textContent="This quotation has expired. You cannot request acceptance; you may still decline the old quotation.";
      box.append(expired);
    }
    const confirmation=document.createElement("label");confirmation.className="commerce-quote-confirm";
    const checkbox=document.createElement("input");checkbox.type="checkbox";
    const detail=document.createElement("span");detail.textContent="I reviewed these exact quotation terms and understand that staff must verify my response.";
    confirmation.append(checkbox,detail);box.append(confirmation);
    const actions=document.createElement("div");actions.className="commerce-quote-actions";
    const feedback=document.createElement("output");feedback.setAttribute("aria-live","polite");
    for(const [decision,label] of [["accept","Request acceptance review"],["decline","Decline quotation"]] as const){
      const button=document.createElement("button");button.type="button";button.textContent=label;
      button.className=decision==="accept"?"primary":"subtle";
      if(decision==="accept"&&!data.window.canAccept)button.disabled=true;
      if(decision==="decline"&&!data.window.canDecline)button.disabled=true;
      button.addEventListener("click",async()=>{
        if(signal?.aborted)return;
        if(!checkbox.checked){feedback.textContent="Confirm that you have reviewed the quotation.";return}
        const currentButtons=actions.querySelectorAll<HTMLButtonElement>("button");
        currentButtons.forEach(b=>b.disabled=true);feedback.textContent="Recording response…";
        try{
          await post("/api/commerce/customer/decision",{
            ticket,secret,quoteHash:data.quoteHash,decision,acknowledged:true
          },signal);
          if(signal?.aborted)return;
          feedback.textContent="Response recorded for human verification. No order or payment was created.";
          confirmation.hidden=true;
        }catch(e){
          if(signal?.aborted)return;
          feedback.textContent=e instanceof Error?e.message:"Unable to record response";
          currentButtons.forEach(b=>b.disabled=false);
        }
      });
      actions.append(button);
    }
    box.append(actions,feedback);
  }catch{
    if(signal?.aborted)return;
    // Do not reveal whether a ticket, password, or manufacturer draft exists.
    target.replaceChildren();
    const unavailable=document.createElement("p");
    unavailable.className="commerce-quote-notice";
    unavailable.setAttribute("role","status");
    unavailable.textContent="No privately issued quotation is available through this receipt right now. Online orders and payments are not enabled.";
    target.append(unavailable);
  }
}
