import {STAFF_HTML_V5D} from "./staff-page-stage5d.mjs";

/**
 * Private staging-readiness shell: introduces no new external resources, analytics
 * or messaging. UI is read-only by default; authorization remains server-side.
 */
const panel=`
<section class="card" id="stage11-readiness" aria-labelledby="stage11-heading">
  <h2 id="stage11-heading">Private environment · Release controls</h2>
  <p id="stage11-status" role="status" aria-live="polite">Checking staff permissions. Changes are disabled until verified.</p>
  <div id="stage11-capabilities" class="grid muted" aria-label="Available private capabilities"></div>
  <p class="muted">The account is protected by Cloudflare Access. Logging in does not authorize customer orders, payments, notifications, or changing business records.</p>
</section>
`;
const css=`
body.af-staff-locked #statusForm,
body.af-staff-locked #quoteForm,
body.af-staff-locked #approvalForm,
body.af-staff-locked #bCatalogForm,
body.af-staff-locked #bApprovalForm,
body.af-staff-locked #bIssueForm,
body.af-staff-locked #bMilestoneForm,
body.af-staff-locked #dTaskForm,
body.af-staff-locked #dTaskCloseForm,
body.af-staff-locked #dDraftForm,
body.af-staff-locked #dRecordForm,
body.af-finance-locked #cAgreementForm,
body.af-finance-locked #cActivateForm,
body.af-finance-locked #cEventForm,
body.af-finance-locked #cVerifyForm,
body.af-finance-locked #cPayoutForm,
body.af-finance-locked #cConfirmForm {display:none!important}
#stage11-readiness{border:1px solid #93bba5;background:#f8fcf9}
#stage11-status{padding:11px 15px;border-radius:8px;background:#f9eee6;color:#694d2c;font-weight:650}
#stage11-readiness[data-status="controlled"] #stage11-status{background:#e1f4e9;color:#125438}
#stage11-capabilities span{display:block;background:white;border:1px solid #d7e5da;padding:10px;border-radius:8px}
`;
const script=`
(async()=>{
 const el=document.getElementById("stage11-readiness");
 const status=document.getElementById("stage11-status");
 const capability=document.getElementById("stage11-capabilities");
 try {
   const ready=await api("/api/commerce/admin/readiness");
   if(!ready||ready.environment!=="aquaform-private-staging"||!ready.capabilities)
     throw Error("Unexpected readiness response");
   const flags=ready.capabilities;
   el.dataset.status=ready.status==="controlled"?"controlled":"locked";
   status.textContent=ready.status==="locked"?
     "READ ONLY — business changes, customer orders and payments remain disabled.":
     "Some internal actions have been approved; review each individual permission below.";
   const items=[
     ["Staff record changes",flags.staffWrites],
     ["Operational record changes",flags.operationalWrites],
     ["Commission records",flags.commissionWrites],
     ["Public customer enquiries",flags.customerEnquiries],
     ["Online payment collection",flags.customerPayments],
     ["Automatic notifications",flags.outboundNotifications]
   ];
   capability.replaceChildren();
   for(const [label,enabled] of items) {
     const tag=document.createElement("span");
     tag.textContent=label+": "+(enabled===true?"Approved":"Disabled");
     capability.append(tag);
   }
   // UI suppression is only informational: the Worker also enforces
   // business and role gates independently for each authenticated POST.
   if(flags.staffWrites===true && flags.operationalWrites===true)
     document.body.classList.remove("af-staff-locked");
   if(flags.commissionWrites===true)
     document.body.classList.remove("af-finance-locked");
 }catch {
   status.textContent="Could not verify release controls. Changes remain hidden. Refresh before any internal work.";
   el.dataset.status="locked";
 }
})();
`;
export const STAFF_HTML_V11=STAFF_HTML_V5D
  .replace("<body>","<body class=\"af-staff-locked af-finance-locked\">")
  .replace("</style>\n","\n"+css+"</style>\n")
  .replace("<main><h1>Commerce operations</h1>","<main>"+panel+"<h1>Commerce operations</h1>")
  .replace("</script></body></html>",script+"</script></body></html>");
