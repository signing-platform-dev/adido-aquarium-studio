import {describe,it,expect} from "vitest";
import {APPROVED_MANUFACTURER_ASSET_IDS,reviewManufacturerAsset,
  type ManufacturerEvidence} from "../src/showcase/assetApproval";
const evidence:ManufacturerEvidence={
 assetId:"concept-mat-sample-001",purpose:"material_scan",
 manufacturer:"Example manufacturer (test fixture)",sourceOwner:"Synthetic rights holder",
 projectReference:"Synthetic property project reference",permissionReference:"Synthetic signed usage reference",
 attribution:"Synthetic image reference lab",permittedHosts:["aquariums.example.test"],
 explicitlyApprovedForPublicDisplay:true,manufacturerConfirmedProduct:true,
 hasIdentifiablePeople:false,sha256:"a".repeat(64),expiresOn:"2027-10-26"
};
describe("Visual V7 independent manufacturer rights gate",()=>{
 it("publishes zero private source media or supplier scans by default",()=>{
  expect(APPROVED_MANUFACTURER_ASSET_IDS).toEqual([]);
  expect(reviewManufacturerAsset(undefined,"aquariums.example.test","2026-10-26").eligible).toBe(false);
 });
 it("requires source rights, manufacturer confirmation and exact public host",()=>{
  expect(reviewManufacturerAsset(evidence,"aquariums.example.test","2026-10-26"))
    .toEqual({eligible:true,reasons:[]});
  expect(reviewManufacturerAsset({...evidence,manufacturerConfirmedProduct:false},
    "aquariums.example.test","2026-10-26").eligible).toBe(false);
  expect(reviewManufacturerAsset(evidence,"unapproved.example.test","2026-10-26").reasons)
    .toContain("Hostname is not explicitly within the media licence");
  expect(reviewManufacturerAsset({...evidence,permissionReference:""},
    "aquariums.example.test","2026-10-26").eligible).toBe(false);
  expect(reviewManufacturerAsset({...evidence,sha256:"not sha256"},
    "aquariums.example.test","2026-10-26").eligible).toBe(false);
 });
 it("requires household and identifiable-person consent before photo publishing",()=>{
  const photo={...evidence,purpose:"portfolio_photo" as const,hasIdentifiablePeople:true};
  const denied=reviewManufacturerAsset(photo,"aquariums.example.test","2026-10-26");
  expect(denied.eligible).toBe(false);
  expect(denied.reasons).toContain("Property owner / interior publishing consent missing");
  expect(denied.reasons).toContain("Identifiable person consent missing");
  expect(reviewManufacturerAsset({...photo,peopleConsentReference:"synthetic people grant",
    residenceConsentReference:"synthetic residence grant"},
    "aquariums.example.test","2026-10-26").eligible).toBe(true);
  expect(reviewManufacturerAsset(evidence,"aquariums.example.test","2028-01-01").reasons)
    .toContain("Publication permission has expired or has an invalid date");
 });
});
