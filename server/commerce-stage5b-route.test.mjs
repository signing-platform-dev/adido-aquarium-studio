import test from "node:test";
import assert from "node:assert/strict";
import {handle5BAdmin,handle5BPublic} from "./commerce-stage5b.mjs";

const origin="https://aquaform.example";
const request=(path,data,otherOrigin=origin)=>new Request(origin+path,{
  method:"POST",headers:{"content-type":"application/json","origin":otherOrigin},
  body:JSON.stringify(data)
});
const deps={
  sameOrigin:r=>r.headers.get("origin")===new URL(r.url).origin,
  parseJSON:async r=>r.json()
};
const staff={email:"staff@example.invalid",staff:true,manufacturer:false};
const maker={email:"maker@example.invalid",staff:false,manufacturer:true};

test("unauthorised staff cannot create manufacturer catalogue approvals",async()=>{
  const db={prepare(){throw Error("Database should not be reached by a denied caller")}};
  const draft={sku:"AQ-DEMO-100",name:"Example cabinet concept",family:"statement",
    specification:"Manufacturer must confirm dimensions and construction"};
  const path="/api/commerce/admin/catalogue";
  const missing=await handle5BAdmin(request(path,draft),{DB:db},null,deps);
  assert.equal(missing.status,401);
  const noManufacturer=await handle5BAdmin(request(path,draft),
    {DB:db,BUSINESS_APPROVED:"true",ENABLE_OPERATIONS_WRITES:"true"},staff,deps);
  assert.equal(noManufacturer.status,403);
  const noOrigin=await handle5BAdmin(request(path,draft,"https://other.example"),
    {DB:db,BUSINESS_APPROVED:"true",ENABLE_OPERATIONS_WRITES:"true"},maker,deps);
  assert.equal(noOrigin.status,403);
});
test("quote details are protected by receipt authentication and same origin",async()=>{
  const input={ticket:"AQ-123456789ABC",secret:"a".repeat(64)};
  const path="/api/commerce/customer/quote";
  assert.equal((await handle5BPublic(request(path,input),{},deps)).status,503);
  const db={prepare(){throw Error("Should not query unauthorised request")}};
  const env={DB:db,ENABLE_CUSTOMER_QUOTE_PORTAL:"true",BUSINESS_APPROVED:"true"};
  assert.equal((await handle5BPublic(request(path,input,"https://other.example"),env,deps)).status,403);
  assert.equal((await handle5BPublic(request(path,{ticket:input.ticket,secret:"incorrect"}),env,deps)).status,404);
});
