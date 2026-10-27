import {validateRequest, calculateDraftQuote, assertTransition, clean} from "./commerce-model.mjs";
import {STAFF_HTML_V13 as STAFF_HTML} from "./staff-page-stage13.mjs";
import {handle5BAdmin,handle5BPublic} from "./commerce-stage5b.mjs";
import {handle5CAdmin} from "./commerce-stage5c.mjs";
import {handle5DAdmin} from "./commerce-stage5d.mjs";
import {projectEnquiryForRole,projectEnquiryListForRole,accessClaimsWithinLifetime} from "./security-stage32.mjs";
import {calendarExpiry} from "./quote-lifecycle-stage33.mjs";
import {customerTrackingSummary} from "./customer-tracking-stage34.mjs";
import {safePublicIntakeError} from "./public-intake-errors-stage41.mjs";

const JSON_HEADERS={"content-type":"application/json; charset=utf-8","cache-control":"no-store",
  "x-content-type-options":"nosniff","referrer-policy":"no-referrer","x-frame-options":"DENY"};
/** Staging staff and manufacturing operations remain read-only until two
 * independent owner-controlled release switches are explicitly enabled.
 * Authentication is necessary but is not sufficient for commercial authority.
 */
export const staffWritesApproved=env=>
  env.BUSINESS_APPROVED==="true" && env.ENABLE_OPERATIONS_WRITES==="true";

/** Private, non-sensitive capability summary. No secrets or personal records. */
export function privateReadiness(env) {
  const allowed=staffWritesApproved(env);
  const commissionAllowed=env.BUSINESS_APPROVED==="true"&&env.ENABLE_COMMISSION_OPERATIONS==="true";
  return {
    environment:"aquaform-private-staging",
    status:!allowed&&!commissionAllowed?"locked":"controlled",
    accessRequired:true,
    capabilities:{
      staffWrites:allowed,
      operationalWrites:allowed,
      commissionWrites:commissionAllowed,
      customerEnquiries: false,
      customerPayments: false,
      outboundNotifications:false
    },
    notice:"Read-only testing environment unless independently authorised. No public orders, payment collection or automated outbound messaging."
  };
}

const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});
const fail=(message,status=400)=>respond({error:message},status);
const randomSecret=(n=32)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
async function sha256(value){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
const list=(str)=>new Set(String(str||"").toLowerCase().split(",").map(x=>x.trim()).filter(Boolean));
function base64url(s){return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0))}
function segmentJSON(s){return JSON.parse(new TextDecoder().decode(base64url(s)))}

/** Verify Cloudflare Access JWT's signature, issuer, AUD, exp, nbf and e-mail allowlist.
 * The reverse proxy / Access app must also protect the staff path.
 */
export async function authorizeStaff(request,env){
  const token=request.headers.get("Cf-Access-Jwt-Assertion");
  // Reject oversized/malformed assertions before decoding, importing keys or
  // contacting Access JWKS. Real RS256 Access JWTs fit comfortably below 8 KiB.
  if(!token||token.length>8192||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD)return null;
  const domain=String(env.ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//,"").replace(/\/$/,"");
  if(!/^[a-zA-Z0-9.-]+\.cloudflareaccess\.com$/.test(domain))return null;
  const pieces=token.split(".");
  if(pieces.length!==3)return null;
  try{
    const [h,p,s]=pieces;
    if(!h||!p||!s||h.length>4096||p.length>4096||s.length>4096)return null;
    const head=segmentJSON(h), claims=segmentJSON(p);
    if(typeof head?.kid!=="string"||head.kid.length<1||head.kid.length>256)
      return null;
    const expectedIssuer="https://"+domain;
    if(head.alg!=="RS256" || !head.kid || claims.iss!==expectedIssuer ||
      !(Array.isArray(claims.aud)?claims.aud.includes(env.ACCESS_AUD):claims.aud===env.ACCESS_AUD) ||
      !accessClaimsWithinLifetime(claims)) return null;
    const email=typeof claims.email==="string"?claims.email.toLowerCase():"";
    const staff=list(env.STAFF_EMAILS),manufacturer=list(env.MANUFACTURER_EMAILS),finance=list(env.FINANCE_EMAILS);
    if(!staff.has(email)&&!manufacturer.has(email)&&!finance.has(email))return null;
    const keys=await fetch(expectedIssuer+"/cdn-cgi/access/certs",{redirect:"error"});
    if(!keys.ok)return null;
    const jwks=await keys.json();
    const jwk=jwks.keys?.find(k=>k.kid===head.kid&&k.kty==="RSA");
    if(!jwk)return null;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const valid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,base64url(s),new TextEncoder().encode(h+"."+p));
    return valid?{email,staff:staff.has(email),manufacturer:manufacturer.has(email),finance:finance.has(email)}:null;
  }catch{return null}
}
async function parseJSON(request,limit=17000){
  if(!/^application\/json(?:\s*;|\s*$)/i.test(request.headers.get("content-type")||""))
    throw new Error("JSON request required");
  const advertised=request.headers.get("content-length");
  if(advertised && (!/^\d+$/.test(advertised)||Number(advertised)>limit))
    throw new Error("Request body too large");
  if(!request.body)throw new Error("JSON request required");
  const reader=request.body.getReader(),parts=[];
  let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>limit){await reader.cancel();throw new Error("Request body too large")}
      parts.push(value);
    }
  }finally{reader.releaseLock()}
  const joined=new Uint8Array(total);
  let offset=0;
  for(const part of parts){joined.set(part,offset);offset+=part.byteLength}
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(joined));
}
async function turnstile(token,request,env){
  if(!env.TURNSTILE_SECRET || typeof token!=="string"||token.length>2048)return false;
  const fields=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});
  const ip=request.headers.get("CF-Connecting-IP");
  if(ip)fields.set("remoteip",ip);
  const result=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {method:"POST",body:fields});
  if(!result.ok)return false;
  const answer=await result.json();
  return answer.success===true &&
    (!env.TURNSTILE_EXPECTED_HOSTNAME || answer.hostname===env.TURNSTILE_EXPECTED_HOSTNAME);
}
/** Customer PII collection must never be enabled by a single mistaken deploy flag.
 * Validate the public origin and privacy URL as well as the configured business gate.
 * Staging and preview bindings intentionally leave BUSINESS_APPROVED unset.
 */
export function intakeReady(env,requestUrl){
  try{
    if(!env.DB || env.ENABLE_REQUEST_INTAKE!=="true" || env.BUSINESS_APPROVED!=="true" ||
       !env.TURNSTILE_SITEKEY || !env.TURNSTILE_SECRET ||
       !env.TURNSTILE_EXPECTED_HOSTNAME || !env.PRIVACY_POLICY_URL ||
       !env.PUBLIC_SITE_ORIGIN||!env.PUBLIC_RATE_LIMITER||
       typeof env.PUBLIC_RATE_LIMITER.limit!=="function"||
       typeof env.RATE_LIMIT_SALT!=="string"||env.RATE_LIMIT_SALT.length<16)return false;
    const site=new URL(env.PUBLIC_SITE_ORIGIN),policy=new URL(env.PRIVACY_POLICY_URL);
    if(site.protocol!=="https:" || site.username || site.password || site.pathname!=="/" ||
       site.search || site.hash || policy.protocol!=="https:" ||
       policy.origin!==site.origin || policy.username || policy.password ||
       policy.pathname==="/" || policy.search || policy.hash ||
       new URL(requestUrl).origin!==site.origin ||
       env.TURNSTILE_EXPECTED_HOSTNAME!==site.hostname)return false;
    return true;
  }catch{return false}
}
function sameOrigin(request){
  const supplied=request.headers.get("origin");
  return supplied!==null && supplied===new URL(request.url).origin;
}
/** Fail closed: Cloudflare Rate Limiting binding, salted network actor, no raw IP in DB.
 * The binding is location-local and approximate; external WAF controls still required.
 * No public tracking/quote/intake feature is enabled when binding or salt is absent.
 */
async function publicLimit(request,env,action){
  const limiter=env.PUBLIC_RATE_LIMITER;
  const ip=request.headers.get("CF-Connecting-IP");
  if(!limiter||typeof limiter.limit!=="function"||!ip||
     typeof env.RATE_LIMIT_SALT!=="string"||env.RATE_LIMIT_SALT.length<16)
    return fail("Public customer service is not yet configured",503);
  const key=await sha256(env.RATE_LIMIT_SALT+":"+ip+":"+action);
  try{
    const result=await limiter.limit({key:action+":"+key});
    return result?.success===true?null:
      fail("Too many requests. Please try again later.",429);
  }catch{
    return fail("Public customer service temporarily unavailable",503);
  }
}
async function event(db,ticket,actor,action,details=""){
  await db.prepare("INSERT INTO audit_log(ticket,actor,action,details,created_at) VALUES(?,?,?,?,?)")
    .bind(ticket,actor,action,details,new Date().toISOString()).run();
}
async function updateWithRevision(db,ticket,revision,statement,parameters,actor,action,details=""){
  const result=await db.prepare(statement).bind(...parameters,ticket,revision).run();
  if(result.meta?.changes!==1)return fail("Request changed. Refresh and retry.",409);
  await event(db,ticket,actor,action,details);
  return null;
}
const caseOf=(db,ticket,identity)=>{
  // Do not even fetch contact data for finance/manufacturer-only accounts.
  const fields=identity.staff?"*":
    identity.manufacturer?
      "ticket,status,quote_status,revision,created_at,updated_at,design_json,quote_json,approved_by,approval_reference,approved_at":
      "ticket,status,quote_status,revision,created_at,updated_at";
  return db.prepare("SELECT "+fields+" FROM enquiries WHERE ticket=?").bind(ticket).first();
};
const parts=(value)=>typeof value==="string"&&/^[A-Z0-9-]{6,45}$/.test(value);

async function admin(request,env,path,identity){
  if(!identity)return fail("Authenticated staff access required",401);
  if(!env.DB)return fail("Database not configured",503);
  if(request.method==="GET"&&path==="/api/commerce/admin/readiness")
    return respond(privateReadiness(env));
  if(request.method!=="GET"&&!staffWritesApproved(env))
    return fail("Private staff changes are disabled until business and operations approvals are complete",503);
  if(request.method==="GET"&&path==="/api/commerce/admin/me")
    return respond(identity);
  if(request.method==="GET"&&path==="/api/commerce/admin/requests"){
    const projection=identity.staff?
      "ticket,name,location,status,quote_status,created_at,updated_at,revision":
      "ticket,status,quote_status,created_at,updated_at,revision";
    const result=await env.DB.prepare("SELECT "+projection+" FROM enquiries ORDER BY created_at DESC LIMIT 75").all();
    const projected=projectEnquiryListForRole(result.results,identity);
    return projected?respond({requests:projected}):fail("Role not allowed",403);
  }
  const match=path.match(/^\/api\/commerce\/admin\/requests\/([A-Z0-9-]+)(?:\/(status|quote|approve))?$/);
  if(!match)return fail("Unknown staff endpoint",404);
  const ticket=match[1],action=match[2];
  if(!parts(ticket))return fail("Unknown ticket",404);
  const row=await caseOf(env.DB,ticket,identity);
  if(!row)return fail("Unknown ticket",404);
  if(request.method==="GET"&&!action){
    const projected=projectEnquiryForRole(row,identity);
    return projected?respond({request:projected}):fail("Role not allowed",403);
  }
  if(request.method!=="POST")return fail("Unsupported method",405);
  if(!sameOrigin(request))return fail("Cross-origin staff changes are not accepted",403);
  const input=await parseJSON(request,7000);
  if(!Number.isInteger(input.revision)||input.revision!==row.revision)return fail("Stale request. Refresh.",409);

  if(action==="status"){
    if(!identity.staff)return fail("Staff role required",403);
    const target=clean(input.status,30),evidence=clean(input.evidence,160);
    if(target==="quoted")
      return fail("Use the quotation issue action to document external delivery first",422);
    if(target==="accepted"){
      const issued=await env.DB.prepare("SELECT quote_hash FROM quote_deliveries WHERE ticket=?").bind(ticket).first();
      const decision=await env.DB.prepare("SELECT quote_hash,decision FROM customer_decisions WHERE ticket=?").bind(ticket).first();
      if(!issued||!decision||decision.decision!=="accept"||decision.quote_hash!==issued.quote_hash)
        return fail("An explicit matching customer quote decision must precede acceptance",422);
    }
    try{assertTransition(row.status,target,row.quote_status==="approved",evidence)}
    catch(e){return fail(e.message,422)}
    const no=await updateWithRevision(env.DB,ticket,row.revision,
      "UPDATE enquiries SET status=?,revision=revision+1,updated_at=? WHERE ticket=? AND revision=?",
      [target,new Date().toISOString()],identity.email,"status:"+target,evidence);
    if(no)return no;
    return respond({ok:true,status:target,revision:row.revision+1});
  }
  if(action==="quote"){
    if(!identity.staff)return fail("Staff role required",403);
    if(row.status!=="reviewing"||row.quote_status==="approved")return fail("Only reviewing enquiries can have a draft quote",422);
    let quote;
    try {quote=calculateDraftQuote(input);const until=calendarExpiry(quote.validUntil);if(!until||until.expired)throw new Error("Quote expiry must be a valid present or future UTC calendar date")}
    catch(e){return fail(e.message,422)}
    const no=await updateWithRevision(env.DB,ticket,row.revision,
      "UPDATE enquiries SET quote_json=?,quote_status='draft',revision=revision+1,updated_at=? WHERE ticket=? AND revision=?",
      [JSON.stringify(quote),new Date().toISOString()],identity.email,"draft_quote","GHS "+quote.totalMinor+" minor units");
    if(no)return no;
    return respond({ok:true,quote,revision:row.revision+1});
  }
  if(action==="approve"){
    if(!identity.manufacturer)return fail("Manufacturer role required for quote approval",403);
    if(row.status!=="reviewing"||row.quote_status!=="draft"||!row.quote_json)
      return fail("An unapproved draft quote is required",422);
    const reference=clean(input.approvalReference,120);
    if(reference.length<5)return fail("Record a real manufacturer approval reference",422);
    // Maker/checker separation: the person proposing the price cannot also
    // act as the independent manufacturer approver merely by holding 2 roles.
    const authored=await env.DB.prepare(
      "SELECT actor FROM audit_log WHERE ticket=? AND action='draft_quote' ORDER BY id DESC LIMIT 1"
    ).bind(ticket).first();
    if(!authored||typeof authored.actor!=="string"||
       authored.actor.trim().toLowerCase()===identity.email.trim().toLowerCase())
      return fail("A separate manufacturer reviewer must approve the drafted quotation",403);
    const no=await updateWithRevision(env.DB,ticket,row.revision,
      "UPDATE enquiries SET quote_status='approved',approved_by=?,approval_reference=?,approved_at=?,revision=revision+1,updated_at=? WHERE ticket=? AND revision=?",
      [identity.email,reference,new Date().toISOString(),new Date().toISOString()],
      identity.email,"manufacturer_approved",reference);
    if(no)return no;
    return respond({ok:true,quoteStatus:"approved",revision:row.revision+1});
  }
  return fail("Unknown staff operation",404);
}

export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(path==="/api/commerce/config" && request.method==="GET")
      return respond({acceptingRequests:intakeReady(env,request.url),
        sitekey:intakeReady(env,request.url)?env.TURNSTILE_SITEKEY:null,
        privacyUrl:intakeReady(env,request.url)?env.PRIVACY_POLICY_URL:null,
        message:intakeReady(env,request.url)?"Requests are reviewed by a human; no price or order is guaranteed.":"Online quotation requests are not yet open."});
    if(path==="/api/commerce/requests" && request.method==="POST"){
      if(!intakeReady(env,request.url))return fail("Online requests are not yet open",503);
      if(!sameOrigin(request))return fail("Cross-origin requests are not accepted",403);
      const limited=await publicLimit(request,env,"enquiry");
      if(limited)return limited;
      try{
        const input=await parseJSON(request);
        if(!await turnstile(input.turnstileToken,request,env))return fail("Human verification failed; retry",403);
        const d=validateRequest(input);
        const ticket="AQ-"+randomSecret(6).toUpperCase();
        const secret=randomSecret();
        const now=new Date().toISOString();
        await env.DB.prepare("INSERT INTO enquiries(ticket,token_hash,name,email,phone,location,note,design_json,consent_version,consent_at,status,quote_status,revision,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,?,?)")
          .bind(ticket,await sha256(secret),d.name,d.email,d.phone,d.location,d.note,d.design,
            input.consentVersion,now,"new","none",now,now).run();
        await event(env.DB,ticket,"customer","requested","consent "+input.consentVersion);
        return respond({ticket,secret,status:"new",message:"Request recorded, not an order. Save the private receipt now."},201);
      }catch(error){
        const safe=safePublicIntakeError(error);
        return fail(safe.message,safe.status);
      }
    }
    if(path==="/api/commerce/track"&&request.method==="POST"){
      if(!env.DB||env.BUSINESS_APPROVED!=="true"||env.ENABLE_CUSTOMER_TRACKING!=="true")
        return fail("Tracking is not yet open",503);
      if(!sameOrigin(request))return fail("Cross-origin requests are not accepted",403);
      const limited=await publicLimit(request,env,"tracking");
      if(limited)return limited;
      try{
        const {ticket,secret}=await parseJSON(request,1200);
        if(!parts(ticket)||typeof secret!=="string"||! /^[0-9a-f]{64}$/.test(secret))return fail("Invalid tracking credentials",400);
        const row=await env.DB.prepare("SELECT e.ticket,e.status,e.updated_at,e.quote_status,d.ticket AS issued FROM enquiries e LEFT JOIN quote_deliveries d ON d.ticket=e.ticket WHERE e.ticket=? AND e.token_hash=?")
          .bind(ticket,await sha256(secret)).first();
        // Deliberately return identical errors for unknown ticket/secret.
        if(!row)return fail("Tracking credentials not recognised",404);
        let milestone=null;
        if(["accepted","in_production","ready","completed"].includes(row.status)){
          milestone=await env.DB.prepare("SELECT stage FROM production_milestones WHERE ticket=? ORDER BY id DESC LIMIT 1")
            .bind(ticket).first();
        }
        const summary=customerTrackingSummary(row,milestone,Boolean(row.issued));
        return summary?respond(summary):fail("Tracking temporarily unavailable",503);
      }catch{return fail("Invalid tracking request",400)}
    }
    if(path.startsWith("/api/commerce/customer/")){
      if(env.BUSINESS_APPROVED!=="true"||env.ENABLE_CUSTOMER_QUOTE_PORTAL!=="true")
        return fail("Customer quotation portal is not yet open",503);
      if(!sameOrigin(request))return fail("Cross-origin requests are not accepted",403);
      const limited=await publicLimit(request,env,"private-quote");
      if(limited)return limited;
      const result=await handle5BPublic(request,env,{parseJSON,sameOrigin});
      if(result)return result;
      return fail("Unknown customer quote endpoint",404);
    }
    if(path==="/staff" || path.startsWith("/api/commerce/admin/")){
      const identity=await authorizeStaff(request,env);
      if(!identity)return fail("Cloudflare Access identity and staff authorisation required",401);
      if(path==="/staff"){
        if(request.method!=="GET")return fail("Method not allowed",405);
        return new Response(STAFF_HTML,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",
          "x-frame-options":"DENY","x-content-type-options":"nosniff","referrer-policy":"no-referrer",
          "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'"}});
      }
      try{
        const stage5d=await handle5DAdmin(request,env,identity,{parseJSON,sameOrigin});
        if(stage5d)return stage5d;
        const stage5c=await handle5CAdmin(request,env,identity,{parseJSON,sameOrigin});
        if(stage5c)return stage5c;
        const stage5b=await handle5BAdmin(request,env,identity,{parseJSON,sameOrigin});
        if(stage5b)return stage5b;
        return await admin(request,env,path,identity);
      }
      catch(e){console.error("Commerce staff operation failed",String(e));return fail("Operation could not complete",500)}
    }
    return fail("Not found",404);
  }
};
