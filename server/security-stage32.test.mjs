import test from "node:test";
import assert from "node:assert/strict";
import {projectEnquiryForRole,projectEnquiryListForRole,
 accessClaimsWithinLifetime} from "./security-stage32.mjs";

const row={
 ticket:"AQ-SYNTH01",name:"Test only",email:"synthetic@example.invalid",
 phone:"0200000000",location:"Fictional town",note:"Private text",
 design_json:'{"version":3}',quote_json:'{"currency":"GHS"}',
 token_hash:"secret-hash-never-return",consent_version:"synthetic-consent",
 status:"reviewing",quote_status:"draft",revision:4,
 created_at:"2026-10-27T00:00:00.000Z",updated_at:"2026-10-27T00:00:00.000Z",
 approved_by:"test@example.invalid",approval_reference:"SYNTHETIC",
 evilFutureColumn:"unreviewed private SQL field"
};
test("stage32 staff projections explicitly whitelist known columns",()=>{
 const out=projectEnquiryForRole(row,{staff:true,manufacturer:false,finance:false});
 assert.equal(out.email,row.email);
 assert.equal(out.token_hash,undefined);
 assert.equal(out.evilFutureColumn,undefined);
 assert.equal(Object.hasOwn(out,"token_hash"),false);
});
test("manufacturer only sees concept and quote; finance gets safe status",()=>{
 const m=projectEnquiryForRole(row,{staff:false,manufacturer:true,finance:false});
 const f=projectEnquiryForRole(row,{staff:false,manufacturer:false,finance:true});
 for(const identity of [m,f])for(const k of ["name","email","phone","location","note","consent_version","token_hash","evilFutureColumn"])
   assert.equal(Object.hasOwn(identity,k),false,k);
 assert.equal(m.design_json,row.design_json);
 assert.equal(m.quote_json,row.quote_json);
 assert.equal(Object.hasOwn(f,"design_json"),false);
 assert.equal(Object.hasOwn(f,"quote_json"),false);
 assert.equal(projectEnquiryForRole(row,{staff:false,manufacturer:false,finance:false}),null);
});
test("stage32 lists are redacted for non-staff and bounded",()=>{
 const actor={staff:false,manufacturer:true,finance:false};
 const out=projectEnquiryListForRole([row],actor);
 assert.equal(out.length,1);
 assert.equal(out[0].ticket,row.ticket);
 for(const k of ["name","location","email","phone","note","quote_json"])
   assert.equal(Object.hasOwn(out[0],k),false,k);
 assert.equal(projectEnquiryListForRole(Array(76).fill(row),actor),null);
 assert.equal(projectEnquiryListForRole([],null),null);
});
test("stage32 Access JWT claim lifetime is bounded and future claims rejected",()=>{
 const now=Date.UTC(2026,9,27),seconds=now/1000;
 const good={exp:seconds+1200,nbf:seconds-5,iat:seconds-20};
 assert.equal(accessClaimsWithinLifetime(good,now),true);
 for(const invalid of [{...good,exp:seconds-1},{...good,exp:seconds+90000},
    {...good,nbf:seconds+300},{...good,iat:seconds+200},
    {...good,iat:seconds+1500},{...good,exp:Infinity},
    {...good,exp:"bad"},null])
    assert.equal(accessClaimsWithinLifetime(invalid,now),false);
});
