/** Unverified client-provided photographs. All references remain PRIVATE until explicit publication and attribution clearance. */
export type Kind="integrated"|"statement"|"compact";
export type Study={id:string;title:string;kind:Kind;description:string;photos:readonly {id:string;alt:string}[];permission:"pending"};
export const categories:[Kind|"all",string][]=[["all","All designs"],["integrated","Integrated interiors"],["statement","Statement aquariums"],["compact","Compact installations"]];
export const studies:readonly Study[]=[
 {id:"media-wall",title:"Aquarium meets architecture",kind:"integrated",description:"A long, low-profile aquarium beneath a television and wood-panelled feature wall.",photos:[{id:"1000146702",alt:"Long blue-lit aquarium beneath a television in a wood-panelled living room."}],permission:"pending"},
 {id:"marble",title:"A marble-finish statement",kind:"statement",description:"Wide aquarium with dramatic blue light and a pale marble-effect cabinet.",photos:[{id:"1000146690",alt:"Wide blue-lit aquarium on a pale marble-effect cabinet."}],permission:"pending"},
 {id:"gold-trim",title:"An elongated centrepiece",kind:"statement",description:"Brightly illuminated long-format aquarium above dark cabinetry with gold-toned glass trim.",photos:[{id:"1000146694",alt:"Long gold-trimmed aquarium on a dark cabinet."}],permission:"pending"},
 {id:"modern-black",title:"Contemporary black cabinetry",kind:"statement",description:"A long glass aquarium and minimalist dark cabinet, set into a furnished living space.",photos:[{id:"1000146696",alt:"Long aquarium over a black cabinet in a living room."}],permission:"pending"},
 {id:"grey-minimal",title:"Architectural grey",kind:"statement",description:"Clean cabinet panels, long horizontal proportions and aquatic accent lighting.",photos:[{id:"1000146693",alt:"Long aquarium on a grey cabinet next to curtains."}],permission:"pending"},
 {id:"white-long",title:"Light architectural lines",kind:"statement",description:"A wide aquarium with crisp white cabinet faces and cool aquatic illumination.",photos:[{id:"1000146692",alt:"Long white-cabinet aquarium beside an archway."}],permission:"pending"},
 {id:"black-compact",title:"The compact classic",kind:"compact",description:"A small freestanding aquarium with a black cabinet and canopy.",photos:[{id:"1000146691",alt:"Compact aquarium with black two-door stand."}],permission:"pending"},
 {id:"white-corner",title:"Quiet corner pieces",kind:"compact",description:"Bright tanks with white cabinets suited to narrower living spaces.",photos:[
  {id:"1000146695",alt:"Small aquarium on white cabinet by sofa."},
  {id:"1000146697",alt:"White three-door aquarium in hallway."},
  {id:"1000146701",alt:"Corner perspective of compact white cabinet aquarium."}
 ],permission:"pending"},
 {id:"slim-interior",title:"An intimate aquatic detail",kind:"integrated",description:"Slim home-entertainment and pedestal formats illustrate unusual placement possibilities.",photos:[
  {id:"1000146700",alt:"Small horizontal aquarium in a home-entertainment console."},
  {id:"1000146699",alt:"Narrow aquarium on dark stand beneath decorative wall art."}
 ],permission:"pending"}
] as const;
export function selectStudies(category:Kind|"all",query=""):Study[]{
 const q=query.trim().toLowerCase();
 return studies.filter(x=>(category==="all"||x.kind===category)&&
  (!q||[x.title,x.description,x.kind].join(" ").toLowerCase().includes(q)));
}
export const sourcePhotoCount=()=>studies.reduce((n,p)=>n+p.photos.length,0);
export const canPublish=(_p:Study)=>false; // Permission, attribution and project identity need explicit external approval.
export function reviewPhotoUrl(id:string,privateReview:boolean):string|null{
 return privateReview&&/^1000146\d{3}$/.test(id)?"/review-media/"+id+".jpg":null;
}
