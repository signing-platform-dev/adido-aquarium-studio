import { type AquariumDesign, type Placement, type AquariumOptions, externalVolumeLitres } from "../state/design";

/** Concept choices awaiting confirmation from the actual aquarium manufacturer. */
export const EQUIPMENT_OPTIONS = {
  waterSystem: [
    ["undecided", "Help me choose"], ["freshwater", "Freshwater"], ["marine", "Saltwater / marine"]
  ],
  standType: [["metal", "Metal-frame stand"], ["cabinet", "Storage cabinet"]],
  finish: [["black", "Matte black"], ["oak", "Light wood"], ["walnut", "Dark walnut"], ["ivory", "Soft ivory"], ["marble", "Marble effect"], ["graphite", "Graphite"]],
  filtration: [["undecided", "Help me choose"], ["internal", "Internal filter"], ["canister", "External canister"], ["sump", "Sump filtration"]],
  lighting: [["standard", "Subtle white"], ["planted", "Planted tank"], ["reef", "Reef-inspired"]],
  services: [["quote", "Aquarium only"], ["delivery", "Delivery requested"], ["installation", "Delivery & installation requested"]]
} as const;

export type ReviewLevel = "information" | "attention";
export interface DesignReview {
  id: string; level: ReviewLevel; heading: string; detail: string;
}
export type PresetId = "nature" | "river" | "minimal" | "reef";
export const DESIGN_PRESETS: readonly { id: PresetId; title: string; subtitle: string; pieces: readonly { assetId: Placement["assetId"]; x: number; z: number; scale: number; rotationY?: number }[] }[] = [
  {
    id: "nature", title: "Nature sanctuary", subtitle: "Layered greens and sculptural wood",
    pieces: [
      {assetId:"driftwood",x:-.18,z:-.13,scale:1.3,rotationY:-.3},
      {assetId:"seiryu",x:-.76,z:-.55,scale:1.1},
      {assetId:"riverstone",x:.34,z:.46,scale:.76},
      {assetId:"anubias",x:-.57,z:-.72,scale:1.06},
      {assetId:"fern",x:.59,z:-.65,scale:1.17},
      {assetId:"grass",x:-.05,z:.65,scale:.89}
    ]
  },
  {
    id: "river", title: "Quiet riverbed", subtitle: "Smooth stone and flowing branches",
    pieces: [
      {assetId:"riverstone",x:-.64,z:-.3,scale:1.2},
      {assetId:"riverstone",x:.4,z:.35,scale:.9},
      {assetId:"seiryu",x:.68,z:-.58,scale:.68},
      {assetId:"driftwood",x:-.05,z:-.17,scale:1.07,rotationY:.6},
      {assetId:"anubias",x:-.43,z:.56,scale:.84},
      {assetId:"grass",x:.62,z:.67,scale:.9}
    ]
  },
  {
    id: "minimal", title: "Modern stillness", subtitle: "Space, balance, and restraint",
    pieces: [
      {assetId:"seiryu",x:-.38,z:-.08,scale:1.48,rotationY:.2},
      {assetId:"riverstone",x:.25,z:.22,scale:.66},
      {assetId:"anubias",x:.49,z:-.53,scale:.77}
    ]
  },
  {
    id: "reef", title: "Ocean-inspired", subtitle: "Marine atmosphere, subject to specialist planning",
    pieces: [
      {assetId:"seiryu",x:-.61,z:-.43,scale:1.34},
      {assetId:"riverstone",x:.49,z:.13,scale:1.03},
      {assetId:"seiryu",x:.69,z:-.55,scale:.70}
    ]
  }
] as const;

export function applyPreset(design: AquariumDesign, preset: PresetId, idPrefix: string): AquariumDesign {
  const config = DESIGN_PRESETS.find(x => x.id === preset);
  if (!config) throw new Error("Unknown concept preset");
  return {
    ...design,
    mood: preset === "reef" ? "marine" : "natural",
    options: { ...design.options, waterSystem: preset === "reef" ? "marine" : "undecided" },
    placements: config.pieces.map((p,i) => ({
      id: idPrefix + "-" + i,
      assetId: p.assetId, x: p.x, z: p.z, rotationY: p.rotationY ?? 0, scale: p.scale
    }))
  };
}

// Coordinates are based on 80% internal horizontal width and 70% internal depth
// so the preview geometry remains visibly clear of the glass boundaries.
// They are indicative placement offsets, not exact hardscape dimensions.
export function placementOffsetsCm(p: Pick<Placement, "x" | "z">, design: Pick<AquariumDesign, "widthCm" | "depthCm">) {
  return {
    xCm: Math.round(p.x * design.widthCm * .40 * 10) / 10,
    zCm: Math.round(p.z * design.depthCm * .35 * 10) / 10
  };
}
export function offsetsToNormalised(xCm: number, zCm: number, design: Pick<AquariumDesign, "widthCm" | "depthCm">): { x: number; z: number } {
  return {
    x: Math.max(-1, Math.min(1, xCm / (design.widthCm * .4))),
    z: Math.max(-1, Math.min(1, zCm / (design.depthCm * .35)))
  };
}
export function snapOffset(value: number, stepCm: number): number {
  if (!stepCm) return value;
  return Math.round(value / stepCm) * stepCm;
}
export function snapPosition(x: number, z: number, design: AquariumDesign) {
  const cm = placementOffsetsCm({ x, z }, design);
  return offsetsToNormalised(snapOffset(cm.xCm, design.options.snapCm),
    snapOffset(cm.zCm, design.options.snapCm), design);
}

export function reviewDesign(d: AquariumDesign): DesignReview[] {
  const list: DesignReview[] = [];
  const add = (id: string, level: ReviewLevel, heading: string, detail: string) =>
    list.push({ id, level, heading, detail });
  const volume = externalVolumeLitres(d);
  const fish = d.placements.filter(p => p.assetId === "goldfish" || p.assetId === "bluefish").length;
  if (d.structure.family === "integrated")
    add("integration", "attention", "Built-in engineering required", "Media-wall routing, floor and cabinet load, access panels, moisture protection, ventilation and electrical isolation require an on-site professional review.");
  if (d.structure.family === "compact" && d.widthCm > 130)
    add("compact-size", "information", "Custom proportions", "Your current length is larger than the compact inspiration. The manufacturer must confirm which form is feasible.");
  if (d.options.waterSystem === "undecided")
    add("water", "information", "Choose the water system", "Confirm freshwater or marine with the manufacturer before selecting livestock or equipment.");
  if (d.options.filtration === "undecided")
    add("filtration", fish ? "attention" : "information", "Filtration not selected", "The manufacturer must select equipment suited to the actual water volume, bioload and operating conditions.");
  if (d.options.waterSystem === "freshwater" && d.options.lighting === "reef")
    add("lighting", "attention", "Check lighting choices", "Reef-oriented lighting may not match freshwater requirements. Ask the manufacturer to review this selection.");
  if (d.options.waterSystem === "marine" && d.options.lighting === "planted")
    add("marine-lighting", "attention", "Marine lighting needs review", "Planted freshwater lighting is not automatically appropriate for marine livestock or coral.");
  if (d.options.waterSystem === "marine" && fish)
    add("fish", "attention", "Fish models are illustrative", "The animated fish are generic concept models. Do not assume they are marine species or compatible with saltwater.");
  if (d.widthCm >= 160 || d.heightCm >= 70 || volume >= 400)
    add("structure", "attention", "Structural design required", "Larger tanks need a professional calculation of glass thickness, bracing, support, floor loads and installation.");
  if (d.options.filtration === "sump")
    add("sump", "information", "Sump installation review", "Sump filtration requires space, plumbing and overflow considerations confirmed by the manufacturer.");
  if (fish)
    add("livestock", "attention", "Animal welfare must be verified", "Fish sizes, stocking limits, species compatibility and care cannot be determined from this visual model.");
  if (d.placements.length > 35)
    add("density", "information", "Consider maintenance space", "Many decorative pieces may restrict cleaning access and space for livestock.");
  add("no-price", "information", "Quote required", "No selection is a guaranteed product, price, safe build or installation. The manufacturer must approve the final specification.");
  return list;
}

export function createBrief(d: AquariumDesign): string {
  const quantity = new Map<string,number>();
  d.placements.forEach(p=>quantity.set(p.assetId,(quantity.get(p.assetId)||0)+1));
  const labels:Record<string,string> = {
    undecided: "Manufacturer advice requested", freshwater: "Freshwater", marine: "Saltwater / marine",
    metal: "Metal-frame stand", cabinet: "Storage cabinet", black: "Matte black",
    oak: "Light wood", walnut: "Dark walnut", ivory:"Soft ivory", marble:"Marble effect", graphite:"Graphite", internal: "Internal",
    canister: "External canister", sump: "Sump", standard: "Subtle white",
    planted: "Planted", reef: "Reef-inspired", quote: "Aquarium only",
    delivery: "Delivery requested", installation: "Delivery and installation requested"
  };
  const options: AquariumOptions = d.options;
  const warnings = reviewDesign(d).filter(x=>x.level==="attention");
  return [
    "AQUAFORM — CUSTOM AQUARIUM DESIGN BRIEF", "NOT AN ORDER / PRICE OR ENGINEERING APPROVAL", "",
    "DIMENSIONS", `Length: ${d.widthCm} cm`, `Front-to-back depth: ${d.depthCm} cm`,
    `Height: ${d.heightCm} cm`, `Approx. external volume: ${externalVolumeLitres(d)} litres (NOT actual water volume)`,
    "", "ARCHITECTURAL FORM — VISUAL CONCEPT ONLY",
    `Family: ${({compact:"Compact cabinet",statement:"Statement cabinet",integrated:"Media-wall integration"} as const)[d.structure.family]}`,
    `Canopy: ${d.structure.canopy}`,
    "", "PREFERENCES — SUBJECT TO AVAILABILITY",
    `Water system: ${labels[options.waterSystem]}`,
    `Stand: ${labels[options.standType]}`,
    `Finish: ${labels[options.finish]}`,
    `Filtration: ${labels[options.filtration]}`,
    `Lighting: ${labels[options.lighting]}`,
    `Service: ${labels[options.services]}`,
    `Visual mood: ${d.mood}, brightness ${d.light}%`,
    "", "DESIGN OBJECTS (VISUAL REFERENCES ONLY)",
    ...([...quantity].length ? [...quantity].map(([id,n])=>`${n} × ${id}`) : ["No decorative components selected"]),
    "", "KEY REVIEW NOTES", ...(warnings.length ? warnings.map(x=>"- "+x.heading+": "+x.detail) : ["- Manufacturer to verify all materials and operating conditions."]),
    "", "Manufacturer must confirm feasibility, final dimensions, material selections, glass safety, equipment sizing, animal welfare, installation, warranty and an actual quotation."
  ].join("\n");
}
