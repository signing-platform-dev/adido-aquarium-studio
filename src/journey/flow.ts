import { studies, type Study } from "../showcase/projects";
import { chooseArchitecture } from "../architecture/families";
import { cloneDesign, type AquariumDesign, type AquariumFamily } from "../state/design";

/** A visual inspiration is not a manufacturer-confirmed product or quotation. */
export type Inspiration = {
  id: string;
  title: string;
  family: AquariumFamily;
  finish: AquariumDesign["options"]["finish"];
  note: string;
};
const PALETTE:Record<string,AquariumDesign["options"]["finish"]>={
  marble:"marble", "gold-trim":"graphite","modern-black":"black",
  "grey-minimal":"graphite","white-long":"ivory","black-compact":"black",
  "white-corner":"ivory","slim-interior":"black","media-wall":"walnut"
};
export function inspirationFor(id:string):Inspiration|null {
  const study=studies.find((p:Study)=>p.id===id);
  if(!study)return null;
  return {
    id:study.id,
    title:study.title,
    family:study.kind==="integrated"?"integrated":study.kind==="compact"?"compact":"statement",
    finish:PALETTE[study.id]??"graphite",
    note:"Visual inspiration only — not a verified manufacturer product, specification or price."
  };
}
export function inspirationFromSearch(search:string):Inspiration|null {
  if(search.length>180)return null;
  const params=new URLSearchParams(search.startsWith("?")?search.slice(1):search);
  const items=params.getAll("inspiration");
  return items.length===1?inspirationFor(items[0]):null;
}
export function designFromInspiration(current:AquariumDesign,id:string):AquariumDesign|null {
  const inspiration=inspirationFor(id);
  if(!inspiration)return null;
  const next=chooseArchitecture(cloneDesign(current),inspiration.family);
  next.options.finish=inspiration.finish;
  return next;
}
/** No photos, contact data or copied designs are ever put into the handoff URL. */
export function inspirationHref(id:string):string|null {
  return inspirationFor(id)?"/?inspiration="+encodeURIComponent(id)+"#architectureChooser":null;
}
export function stepHref(step:"discover"|"structure"|"design"|"room"|"review"):string {
  switch(step){
    case "discover": return "/collection/#projects";
    case "structure": return "/#architectureChooser";
    case "design": return "/#designWorkspace";
    case "room": return "/#roomPlannerArea";
    case "review": return "/#commerceArea";
  }
}
