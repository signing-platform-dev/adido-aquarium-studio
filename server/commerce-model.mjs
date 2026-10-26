// Stage 5A: server-side contracts. Never treat visual concepts as approved products.
export const STATES = ["new", "reviewing", "quoted", "accepted", "in_production", "ready", "completed", "closed"];
export const MOVES = Object.freeze({
  new: ["reviewing", "closed"],
  reviewing: ["quoted", "closed"],
  quoted: ["accepted", "closed"],
  accepted: ["in_production", "closed"],
  in_production: ["ready"],
  ready: ["completed"],
  completed: [],
  closed: []
});
const OPTIONS = Object.freeze({
  waterSystem: ["undecided","freshwater","marine"],
  standType: ["metal","cabinet"],
  finish: ["black","oak","walnut"],
  filtration: ["undecided","internal","canister","sump"],
  lighting: ["standard","planted","reef"],
  services: ["quote","delivery","installation"],
  snapCm: [0,2,5,10]
});
const ASSETS = new Set(["seiryu","riverstone","driftwood","anubias","fern","grass","goldfish","bluefish"]);
export const clean = (value, limit) => typeof value === "string" ? value.trim().slice(0,limit) : "";
export const inRange = (n,min,max) => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;

export function validateDesign(d) {
  if (!d || typeof d !== "object" || ![2,3].includes(d.version) ||
      !inRange(d.widthCm,60,200) || !inRange(d.depthCm,30,80) ||
      !inRange(d.heightCm,35,80) || !inRange(d.light,25,100) ||
      !["natural","evening","marine"].includes(d.mood) ||
      !d.options || typeof d.options !== "object" ||
      !Array.isArray(d.placements) || d.placements.length > 120) return false;
  if(d.version===3 && (!d.structure || typeof d.structure!=="object" ||
     !["compact","statement","integrated"].includes(d.structure.family) ||
     !["open","slim","hood"].includes(d.structure.canopy)))return false;
  for (const [k,values] of Object.entries(OPTIONS)){
    const allowed = d.version===3 && k==="finish" ? [...values,"ivory","marble","graphite"] : values;
    if(!allowed.includes(d.options[k]))return false;
  }
  const ids = new Set();
  for (const p of d.placements) {
    if (!p || typeof p !== "object" ||
        typeof p.id !== "string" || !p.id || p.id.length > 80 || ids.has(p.id) ||
        !ASSETS.has(p.assetId) || !inRange(p.x,-1,1) || !inRange(p.z,-1,1) ||
        !inRange(p.scale,.25,3) || !inRange(p.rotationY,-Math.PI*200,Math.PI*200)) return false;
    ids.add(p.id);
  }
  return true;
}

export function validateRequest(input) {
  if (!input || typeof input !== "object") throw new Error("Request payload is invalid");
  const name=clean(input.name,100), email=clean(input.email,160).toLowerCase();
  const phone=clean(input.phone,32), location=clean(input.location,100);
  const note=clean(input.note,600);
  if (name.length<2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\+?[\d ()-]{7,32}$/.test(phone) || location.length<2) throw new Error("Contact fields are incomplete");
  if (input.consent !== true || input.consentVersion !== "commerce-2026-10-26")
    throw new Error("Explicit data-processing consent is required");
  if (!validateDesign(input.design)) throw new Error("Aquarium design is invalid");
  // Persist only the versioned design fields the renderer understands.
  // Rejecting unknown parts from storage prevents unexpected private room data
  // from being smuggled into an otherwise valid design object.
  const d=input.design;
  const canonical={
    version:d.version,
    ...(d.version===3?{structure:{family:d.structure.family,canopy:d.structure.canopy}}:{}),
    widthCm:d.widthCm,depthCm:d.depthCm,heightCm:d.heightCm,
    light:d.light,mood:d.mood,
    options:Object.fromEntries(Object.keys(OPTIONS).map(key=>[key,d.options[key]])),
    placements:d.placements.map(p=>({id:p.id,assetId:p.assetId,x:p.x,z:p.z,rotationY:p.rotationY,scale:p.scale}))
  };
  const design=JSON.stringify(canonical);
  if (design.length>14500) throw new Error("Design exceeds the request size limit");
  return {name,email,phone,location,note,design};
}

export function calculateDraftQuote(input) {
  if (!input || !Array.isArray(input.items) || input.items.length<1 || input.items.length>25)
    throw new Error("Specify 1-25 manufacturer-reviewed line items");
  const items=input.items.map((item)=>{
    const description=clean(item.description,140), qty=item.quantity, unitMinor=item.unitMinor;
    if (!description || !Number.isSafeInteger(qty) || qty<1 || qty>100 ||
        !Number.isSafeInteger(unitMinor) || unitMinor<0 || unitMinor>100_000_000)
      throw new Error("Invalid quote line item");
    return {description,quantity:qty,unitMinor,lineMinor:qty*unitMinor};
  });
  const extras=["deliveryMinor","installationMinor","taxMinor"].map(k=>{
    const value=input[k]??0;
    if(!Number.isSafeInteger(value)||value<0||value>100_000_000)throw new Error("Invalid charge: "+k);
    return value;
  });
  const totalMinor=items.reduce((a,i)=>a+i.lineMinor,0)+extras.reduce((a,n)=>a+n,0);
  if(!Number.isSafeInteger(totalMinor)||totalMinor<=0||totalMinor>1_000_000_000)
    throw new Error("Quotation must have a valid positive total");
  const currency="GHS", validUntil=clean(input.validUntil,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || Number.isNaN(Date.parse(validUntil+"T00:00:00Z")))
    throw new Error("Supply a valid quotation expiry date");
  return {currency,items,deliveryMinor:extras[0],installationMinor:extras[1],
    taxMinor:extras[2],totalMinor,validUntil,
    manufacturerReference:clean(input.manufacturerReference,120),
    qualifications:clean(input.qualifications,800)};
}

export function assertTransition(from,to,hasApprovedQuote,evidence) {
  if (!Object.hasOwn(MOVES,from) || !MOVES[from].includes(to)) throw new Error("Invalid status transition");
  if(to==="quoted" && !hasApprovedQuote) throw new Error("Manufacturer approval required before quotation");
  if(to==="accepted" && clean(evidence,160).length<5) throw new Error("Record evidence of customer acceptance");
  if(to==="closed" && clean(evidence,160).length<5) throw new Error("Record a reason for closure");
  return true;
}
