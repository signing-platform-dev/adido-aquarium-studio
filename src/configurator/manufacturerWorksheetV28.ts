import {type AquariumDesign,validateDesign,externalVolumeLitres} from "../state/design";
import {reviewDesign} from "./logic";

/** Preference documentation only. No entry in this report is a supplier sign-off. */
export type WorksheetStatus="decision-needed"|"selected-for-review"|"specialist-review";
export interface WorksheetItem{
  id:string;subject:string;status:WorksheetStatus;
  customerPreference:string;manufacturerQuestion:string;
}
export interface ManufacturerWorksheet{
  schemaVersion:1;
  format:"AQUAFORM_CONCEPT_REVIEW_WORKSHEET";
  intent:"offline_manual_review_only";
  envelope:{widthCm:number;depthCm:number;heightCm:number;externalBoundingVolumeLitres:number};
  rows:readonly WorksheetItem[];
  attentionNotes:readonly {id:string;heading:string;detail:string}[];
  reviewRequired:true;
  noPrices:true;
  noEngineeringApproval:true;
  noProductAvailability:true;
  noAutomaticSubmission:true;
  noCustomerIdentity:true;
}
const DESCRIPTION={
  compact:"Compact cabinet",statement:"Statement cabinet",integrated:"Architectural media-wall",
  metal:"Metal frame",cabinet:"Storage cabinet",
  black:"Matte black",oak:"Light wood",walnut:"Dark walnut",
  ivory:"Ivory",marble:"Marble effect",graphite:"Graphite",
  internal:"Internal filter",canister:"Canister filter",sump:"Sump system",
  standard:"Standard lighting",planted:"Planted-tank lighting",reef:"Reef-inspired lighting",
  quote:"Aquarium only",delivery:"Delivery requested",installation:"Delivery and installation"
} as const;

export function buildManufacturerWorksheet(raw:AquariumDesign):ManufacturerWorksheet{
  const d=validateDesign(raw);
  if(!d)throw Error("A valid aquarium concept is required for the manufacturer worksheet");
  const rows:WorksheetItem[]=[];
  const add=(id:string,subject:string,status:WorksheetStatus,customerPreference:string,manufacturerQuestion:string)=>{
    rows.push({id,subject,status,customerPreference,manufacturerQuestion});
  };
  add("dimensions","Tank envelope","specialist-review",
    d.widthCm+" × "+d.depthCm+" × "+d.heightCm+" cm · external concept",
    "Confirm feasible glass sizes, thickness, bracing, water volume, access and load; issue signed shop drawings.");
  add("architecture","Architectural integration","specialist-review",
    DESCRIPTION[d.structure.family]+" · "+d.structure.canopy+" canopy",
    "Confirm structure, wall/floor support, ventilation, condensation protection and maintenance clearance.");
  add("cabinet","Cabinet and material","specialist-review",
    DESCRIPTION[d.options.standType]+" · "+DESCRIPTION[d.options.finish],
    "Verify material durability, load-bearing capacity, finish availability and humidity suitability.");
  add("water","Water system",d.options.waterSystem==="undecided"?"decision-needed":"selected-for-review",
    d.options.waterSystem==="undecided"?"Advice requested":d.options.waterSystem==="marine"?"Marine":"Freshwater",
    "Confirm actual water chemistry and the compatibility of any proposed animals and plants.");
  add("filtration","Filtration",d.options.filtration==="undecided"?"decision-needed":"specialist-review",
    d.options.filtration==="undecided"?"Advice requested":DESCRIPTION[d.options.filtration],
    "Specify flow, equipment, plumbing, power protection, maintenance and realistic water volume.");
  add("lighting","Lighting","specialist-review",
    DESCRIPTION[d.options.lighting]+" · artistic brightness "+d.light+"%",
    "Confirm suitable electrical fittings and actual plant/livestock requirements; the slider is not a measured light output.");
  add("aquascape","Visual composition","specialist-review",
    d.placements.length+" illustrated placements",
    "Verify actual species, care, swimming room, hardscape stability and cleaning clearances.");
  add("services","Delivery and installation","specialist-review",
    DESCRIPTION[d.options.services],
    "Confirm delivery access, geographic coverage, installation scope, safety checks and written warranty terms.");
  const attentionNotes=reviewDesign(d)
    .filter(item=>item.level==="attention")
    .map(item=>({id:item.id,heading:item.heading,detail:item.detail}));
  return {
    schemaVersion:1,format:"AQUAFORM_CONCEPT_REVIEW_WORKSHEET",
    intent:"offline_manual_review_only",
    envelope:{widthCm:d.widthCm,depthCm:d.depthCm,heightCm:d.heightCm,
      externalBoundingVolumeLitres:externalVolumeLitres(d)},
    rows,attentionNotes,
    reviewRequired:true,noPrices:true,noEngineeringApproval:true,
    noProductAvailability:true,noAutomaticSubmission:true,noCustomerIdentity:true
  };
}
