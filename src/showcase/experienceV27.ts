import {studies,selectStudies,type Kind,type Study} from "./projects";

export type CollectionSort="curated"|"name-asc"|"name-desc";
export type Direction="all"|"quiet-corner"|"centre-stage"|"built-in";
/** Editorial directions, not manufacturer sizes or measured room-fit promises. */
export const directions:readonly {id:Direction;label:string;category:Kind|"all";guidance:string}[]=[
 {id:"all",label:"All ideas",category:"all",guidance:"Explore conceptual aquarium formats."},
 {id:"quiet-corner",label:"A quieter corner",category:"compact",guidance:"Start with intimate cabinet formats; measure the room before installing."},
 {id:"centre-stage",label:"A focal point",category:"statement",guidance:"Explore longer furniture-led compositions and cabinet finishes."},
 {id:"built-in",label:"Part of the architecture",category:"integrated",guidance:"Explore media-wall concepts; electrical and structural review is essential."}
] as const;

export function browseStudies(
  direction:Direction="all",query="",sort:CollectionSort="curated"
):Study[]{
  const option=directions.find(x=>x.id===direction);
  if(!option||!["curated","name-asc","name-desc"].includes(sort))
    throw Error("Unsupported showroom navigation");
  const matches=selectStudies(option.category,query.slice(0,90));
  if(sort==="curated")return matches;
  return matches.sort((a,b)=>{
    const order=a.title.localeCompare(b.title,"en",{sensitivity:"base"});
    return sort==="name-asc"?order:-order;
  });
}
export interface DesignComparison {
  id:string;title:string;format:string;direction:string;
  manufacturerReview:string;action:string;
}
const STORIES:Readonly<Record<Kind,{format:string;direction:string;review:string}>>={
 compact:{
   format:"Compact / freestanding direction",
   direction:"A smaller-format visual starting point for quieter spaces.",
   review:"Verify cabinet support, cleaning access, electricity and the real room footprint."
 },
 statement:{
   format:"Statement / furniture-led direction",
   direction:"An elongated focal piece built around the room's furniture language.",
   review:"Verify load, actual glass dimensions, floor support and safe filtration access."
 },
 integrated:{
   format:"Integrated / architectural direction",
   direction:"An aquarium visually aligned with cabinetry or feature-wall elements.",
   review:"Verify structural separation, condensation, electricity, airflow and maintenance access."
 }
};
export function describeComparison(study:Study):DesignComparison {
  const x=STORIES[study.kind];
  return {
    id:study.id,title:study.title,format:x.format,
    direction:x.direction,manufacturerReview:x.review,
    action:"View 3D inspiration (concept only)"
  };
}
/** Ephemeral selections: IDs only. No customer data or analytics. */
export class CompareSelection{
  private ids:string[]=[];
  toggle(id:string):"selected"|"removed"|"full"|"invalid"{
    if(!studies.some(s=>s.id===id))return "invalid";
    if(this.ids.includes(id)){this.ids=this.ids.filter(x=>x!==id);return "removed";}
    if(this.ids.length>=2)return "full";
    this.ids.push(id);return "selected";
  }
  clear():void{this.ids=[];}
  includes(id:string):boolean{return this.ids.includes(id);}
  get selected():readonly Study[]{
    return this.ids.map(id=>studies.find(s=>s.id===id)!).filter(Boolean);
  }
  get count():number{return this.ids.length;}
}
