/** Stage 5D: private operational workflow, not automatic email/WhatsApp transmission. */
export const TEMPLATES=Object.freeze({
 enquiry_ack:{recipient:"customer",label:"Enquiry received",statuses:["new","reviewing","quoted","accepted","in_production","ready","completed"]},
 quote_available:{recipient:"customer",label:"Manufacturer quote available",statuses:["quoted","accepted","in_production","ready","completed"]},
 order_progress:{recipient:"customer",label:"Order progress update",statuses:["accepted","in_production","ready","completed"]},
 handover_review:{recipient:"customer",label:"Handover arrangements",statuses:["ready","completed"]},
 maker_review:{recipient:"manufacturer",label:"Manufacturer review requested",statuses:["new","reviewing","quoted","accepted","in_production","ready"]}
});
export const CHANNELS=Object.freeze(["email","whatsapp","phone","in_person"]);
export const TASK_KINDS=Object.freeze(["review_enquiry","prepare_quote","follow_up","check_installation","reconcile_payment"]);
export const ASSIGNEES=Object.freeze(["staff","manufacturer","finance"]);
const limited=(x,n)=>typeof x==="string"?x.trim().slice(0,n):"";
export const validDay=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)
  &&!Number.isNaN(Date.parse(x+"T00:00:00Z"))
  &&new Date(Date.parse(x+"T00:00:00Z")).toISOString().startsWith(x);
export const validTicket=x=>typeof x==="string"&&/^AQ-[0-9A-F]{12}$/.test(x);
export function validateCommsDraft(x,caseRow){
  if(!x||!caseRow||!validTicket(x.ticket))throw Error("Known enquiry ticket is required");
  const template=TEMPLATES[x.template],channel=x.channel;
  if(!template||!CHANNELS.includes(channel))throw Error("Approved template and manual contact channel required");
  if(!template.statuses.includes(caseRow.status))
    throw Error("Current enquiry status does not support this communication");
  if(x.sourceRevision!==caseRow.revision||!Number.isSafeInteger(x.sourceRevision))
    throw Error("Enquiry changed; refresh before drafting communication");
  return {ticket:x.ticket,template:x.template,recipient:template.recipient,channel,
    sourceRevision:x.sourceRevision};
}
export function validateExternalDispatch(x){
 const ref=limited(x.reference,180);
 if(ref.length<8||x.confirmExternalDelivery!==true)
   throw Error("Confirm actual external delivery with a documentary reference");
 return {reference:ref};
}
export function validateTask(x){
 const kind=x?.kind,assignee=x?.assignee,dueDate=x?.dueDate;
 if(!TASK_KINDS.includes(kind)||!ASSIGNEES.includes(assignee)||!validDay(dueDate))
   throw Error("A supported operational task, assignee and valid due date are required");
 const details=limited(x.details,200);
 if(details.length<8)throw Error("Short internal task description required");
 return {kind,assignee,dueDate,details};
}
export function validateCompletion(x){
 const evidence=limited(x?.evidence,200);
 if(evidence.length<8||x?.confirmComplete!==true)
   throw Error("Confirm actual completion with supporting evidence");
 return {evidence};
}
export function noticeText(template,ticket){
 if(!validTicket(ticket)||!TEMPLATES[template])throw Error("Template is not available");
 switch(template){
  case "enquiry_ack":return `We have received aquarium enquiry ${ticket}. Our team will review the design and contact you with the next steps. This is not a confirmed order or price.`;
  case "quote_available":return `A manufacturer-reviewed quotation has been prepared for enquiry ${ticket}. Please use your original private enquiry receipt to check the quotation, or contact our team. No payment is required through this message.`;
  case "order_progress":return `There is an update on aquarium enquiry ${ticket}. Please contact the team for the confirmed installation or production details. Do not rely on this message for dates or dimensions.`;
  case "handover_review":return `Your aquarium enquiry ${ticket} may be approaching handover. The manufacturer will confirm the arrangements separately. This message does not confirm installation completion.`;
  case "maker_review":return `An AQUAFORM aquarium request ${ticket} requires manufacturer review. Sign in to the protected dashboard; customer data must not be forwarded outside approved channels.`;
  default:throw Error("Template not available");
 }
}
export function operationsStats(rows,overdue,comms){
 const statuses={new:0,reviewing:0,quoted:0,accepted:0,in_production:0,ready:0,completed:0,closed:0};
 for(const row of rows){
   if(!Object.hasOwn(statuses,row.status)||!Number.isInteger(row.n)||row.n<0)
     throw Error("Invalid operational count");
   statuses[row.status]=row.n;
 }
 if(!Number.isInteger(overdue)||overdue<0||!Number.isInteger(comms)||comms<0)
   throw Error("Invalid operational aggregate");
 return {statuses,openEnquiries:statuses.new+statuses.reviewing+statuses.quoted+
  statuses.accepted+statuses.in_production+statuses.ready,
  overdueTasks:overdue,recordedExternalCommunications:comms};
}
