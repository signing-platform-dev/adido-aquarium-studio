import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";

const source=(p:string)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

describe("Stage 36 private quotation race regression (source invariants)",()=>{
 it("cancels previous receipt tracking before starting another request",()=>{
   const commerce=source("src/commerce/stage5.ts");
   expect(commerce).toContain("activeTrackingRequest?.abort()");
   expect(commerce).toContain("activeTrackingRequest=controller");
   expect(commerce).toContain("signal:controller.signal");
   expect(commerce).toMatch(/const data=await response\.json\(\)[\s\S]*?if\(controller\.signal\.aborted\)return;/);
 });
 it("propagates cancellation into private quote and response submission",()=>{
   const commerce=source("src/commerce/stage5.ts");
   const quote=source("src/commerce/stage5b-customer.ts");
   expect(commerce).toContain('String(values.get("secret")).trim(),controller.signal)');
   expect(quote).toContain('signal?:AbortSignal');
   expect(quote).toContain("cache:\"no-store\",signal");
   expect(quote).toContain('},signal)');
   expect(quote.match(/if\(signal\?\.aborted\)return/g)?.length).toBeGreaterThanOrEqual(4);
 });
 it("keeps receipts outside browser links and storage",()=>{
   const quote=source("src/commerce/stage5b-customer.ts");
   expect(quote).not.toContain("localStorage");
   expect(quote).not.toContain("sessionStorage");
   expect(quote).not.toContain("URLSearchParams");
   expect(quote).toContain("receipt");
 });
});
