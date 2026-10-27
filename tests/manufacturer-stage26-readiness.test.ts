import {describe,it,expect} from "vitest";
import {validCalendarDate,reviewManufacturerAsset,
  APPROVED_MANUFACTURER_ASSET_IDS,type ManufacturerEvidence} from "../src/showcase/assetApproval";
import {reviewManufacturerProduct,mayPublishManufacturerProduct,matchesReviewedSpecificationDigest,
  PUBLIC_MANUFACTURER_SPEC_SHA256,CURRENT_MANUFACTURER_CATALOG,
  type ManufacturerProductEvidence} from "../src/showcase/manufacturerSpecifications";
const futureProduct:ManufacturerProductEvidence={
 productId:"fixture-safe-100",family:"statement",publicModelName:"Fictional demonstration vessel",
 lengthCm:140,depthCm:50,heightCm:50,
 glassSpecificationRef:"synthetic glass technical signoff",
 cabinetLoadAssessmentRef:"synthetic cabinet load check",
 electricalInstallationRef:"synthetic electrical reference",
 filtrationCompatibilityRef:"synthetic filtration review",
 serviceAreaApprovalRef:"synthetic approved delivery area",
 warrantyTermsRef:"synthetic published warranty terms",
 quoteAuthorityRef:"synthetic signed authority reference",
 manufacturerSignoffRef:"synthetic manufacturer signoff",
 documentationCheckedOn:"2026-10-27",
 permissionForProductClaims:true,independentTechnicalReviewComplete:true,
 publicSpecificationSha256:"a".repeat(64)
};
const futureVideo:ManufacturerEvidence={
 assetId:"fixture-video-100",purpose:"portfolio_video",
 manufacturer:"Example manufacturer fixture",sourceOwner:"Fixture rights owner",
 projectReference:"Synthetic customer project record",
 permissionReference:"Synthetic media usage grant",
 attribution:"Example creator attribution",permittedHosts:["review.example.test"],
 explicitlyApprovedForPublicDisplay:true,manufacturerConfirmedProduct:true,
 residenceConsentReference:"Synthetic property owner consent",
 hasIdentifiablePeople:false,sha256:"b".repeat(64),expiresOn:"2027-01-15"
};
describe("Stage26 fail-closed supplier evidence and licensing",()=>{
 it("keeps all manufacturer materials and saleable products unlaunched",()=>{
   expect(CURRENT_MANUFACTURER_CATALOG).toEqual([]);
   expect(PUBLIC_MANUFACTURER_SPEC_SHA256).toEqual({});
   expect(APPROVED_MANUFACTURER_ASSET_IDS).toEqual([]);
   expect(mayPublishManufacturerProduct(futureProduct)).toBe(false);
 });
 it("requires a separate explicitly keyed spec digest even with synthetic complete evidence",()=>{
   expect(reviewManufacturerProduct(futureProduct)).toEqual({reviewReady:true,blockers:[]});
   expect(matchesReviewedSpecificationDigest("fixture-safe-100","a".repeat(64),{"fixture-safe-100":"b".repeat(64)})).toBe(false);
   expect(matchesReviewedSpecificationDigest("fixture-safe-100","a".repeat(64),{"fixture-safe-100":"a".repeat(64)})).toBe(true);
   expect(mayPublishManufacturerProduct(futureProduct)).toBe(false);
 });
 it("refuses fabricated sizes, review permissions and missing engineering signoff",()=>{
   expect(reviewManufacturerProduct(undefined).reviewReady).toBe(false);
   expect(reviewManufacturerProduct({...futureProduct,lengthCm:Infinity}).reviewReady).toBe(false);
   expect(reviewManufacturerProduct({...futureProduct,permissionForProductClaims:false}).reviewReady).toBe(false);
   expect(reviewManufacturerProduct({...futureProduct,glassSpecificationRef:""}).reviewReady).toBe(false);
   expect(reviewManufacturerProduct({...futureProduct,independentTechnicalReviewComplete:false}).reviewReady).toBe(false);
   expect(reviewManufacturerProduct({...futureProduct,documentationCheckedOn:"2026-02-30"}).reviewReady).toBe(false);
 });
 it("screens video rights, correct calendar expiry and identifiable people",()=>{
   expect(validCalendarDate("2028-02-29")).toBe(true);
   for(const invalid of ["2027-02-29","2026-02-30","2026-13-01","not-a-date"])
     expect(validCalendarDate(invalid)).toBe(false);
   expect(reviewManufacturerAsset(futureVideo,"review.example.test","2026-10-27").eligible).toBe(true);
   expect(reviewManufacturerAsset({...futureVideo,residenceConsentReference:""},
     "review.example.test","2026-10-27").eligible).toBe(false);
   expect(reviewManufacturerAsset({...futureVideo,hasIdentifiablePeople:true},
     "review.example.test","2026-10-27").eligible).toBe(false);
   expect(reviewManufacturerAsset({...futureVideo,expiresOn:"2026-02-30"},
     "review.example.test","2026-10-27").eligible).toBe(false);
 });
});
