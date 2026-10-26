import { cloneDesign, type AquariumDesign, type AquariumFamily } from "../state/design";

/** These are format inspiration templates, NOT confirmed manufacturer products. */
export const ARCHITECTURE_FAMILIES = [
  { id:"compact", label:"Compact cabinet", detail:"Freestanding, intimate scale", inspiration:"Corner, study or smaller living spaces",
    widthCm:80,depthCm:40,heightCm:45, finish:"ivory",canopy:"hood" },
  { id:"statement",label:"Statement cabinet",detail:"Long architectural centrepiece",inspiration:"Living rooms, reception spaces and offices",
    widthCm:150,depthCm:50,heightCm:55,finish:"walnut",canopy:"slim" },
  { id:"integrated",label:"Media-wall integration",detail:"Long low-profile interior feature",inspiration:"Television cabinetry and bespoke wall units",
    widthCm:190,depthCm:40,heightCm:35,finish:"graphite",canopy:"slim" }
] as const satisfies readonly {id:AquariumFamily;label:string;detail:string;inspiration:string;widthCm:number;depthCm:number;heightCm:number;finish:AquariumDesign["options"]["finish"];canopy:AquariumDesign["structure"]["canopy"]}[];

export function familyById(family:AquariumFamily){
  return ARCHITECTURE_FAMILIES.find(f=>f.id===family) ?? ARCHITECTURE_FAMILIES[1];
}

/** Preserve existing placements (including fish and any saved composition) and unrelated preferences.
 * Switches canonical starting proportions and cabinet finish in one undoable design mutation.
 */
export function chooseArchitecture(current:AquariumDesign, family:AquariumFamily):AquariumDesign {
  const selected=familyById(family);
  const next=cloneDesign(current);
  next.structure={family:selected.id,canopy:selected.canopy};
  next.widthCm=selected.widthCm;next.depthCm=selected.depthCm;next.heightCm=selected.heightCm;
  next.options={...next.options,standType:"cabinet",finish:selected.finish};
  return next;
}
