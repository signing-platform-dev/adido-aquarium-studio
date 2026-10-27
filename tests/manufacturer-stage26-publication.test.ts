import {describe,it,expect} from "vitest";
import {mayExposeRealManufacturerMedia,manufacturerReleaseStatus} from "../src/showcase/mediaPublicationV26";
import type {ManufacturerEvidence} from "../src/showcase/assetApproval";
const fixture:ManufacturerEvidence={
  assetId:"fixture-video-test",purpose:"portfolio_video",
  manufacturer:"Synthetic example supplier",
  sourceOwner:"Synthetic source owner",
  projectReference:"Synthetic project record",
  permissionReference:"Synthetic signed rights grant",
  attribution:"Synthetic credit line",
  permittedHosts:["aquaform.example.test"],
  explicitlyApprovedForPublicDisplay:true,
  manufacturerConfirmedProduct:true,
  residenceConsentReference:"Synthetic room publishing consent",
  hasIdentifiablePeople:false,
  sha256:"a".repeat(64),
  expiresOn:"2027-01-01"
};
describe("Stage26 independent no-publication gate",()=>{
 it("is disabled on both photo/video and engineering-claim channels",()=>{
  expect(manufacturerReleaseStatus()).toEqual({
    licensedMediaCount:0,approvedProductSpecificationCount:0,
    mediaEnabled:false,productClaimsEnabled:false
  });
  expect(mayExposeRealManufacturerMedia(fixture,"aquaform.example.test","2026-10-27")).toBe(false);
 });
 it("does not open media even if input claims rights were granted",()=>{
  expect(mayExposeRealManufacturerMedia({...fixture,permissionReference:"different grant"},
    "aquaform.example.test","2026-10-27")).toBe(false);
  expect(mayExposeRealManufacturerMedia(undefined,"aquaform.example.test","2026-10-27")).toBe(false);
 });
});
