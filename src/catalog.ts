export type AssetCategory = "hardscape" | "plants" | "fish";
export type AssetId = "seiryu" | "riverstone" | "driftwood" | "anubias" | "fern" | "grass" | "goldfish" | "bluefish";

export interface CatalogAsset {
  readonly id: AssetId;
  readonly name: string;
  readonly category: AssetCategory;
  readonly description: string;
  readonly suggestedScale: number;
  /** Placeholder graphics only. Availability and livestock suitability remain unverified. */
  readonly conceptOnly: true;
}

export const catalog: readonly CatalogAsset[] = [
  { id: "seiryu", name: "Mountain stone", category: "hardscape", description: "Angular grey hardscape", suggestedScale: 1, conceptOnly: true },
  { id: "riverstone", name: "River stone", category: "hardscape", description: "Rounded stone texture", suggestedScale: 0.85, conceptOnly: true },
  { id: "driftwood", name: "Driftwood", category: "hardscape", description: "Branching natural form", suggestedScale: 1.05, conceptOnly: true },
  { id: "anubias", name: "Broadleaf plant", category: "plants", description: "Dense tropical greenery", suggestedScale: 0.95, conceptOnly: true },
  { id: "fern", name: "Aquatic fern", category: "plants", description: "Feathery planting", suggestedScale: 1, conceptOnly: true },
  { id: "grass", name: "Carpet grass", category: "plants", description: "Soft foreground texture", suggestedScale: 0.8, conceptOnly: true },
  { id: "goldfish", name: "Golden fish (concept)", category: "fish", description: "Animated swimming reference", suggestedScale: 0.95, conceptOnly: true },
  { id: "bluefish", name: "Blue fish (concept)", category: "fish", description: "Animated swimming reference", suggestedScale: 0.95, conceptOnly: true }
] as const;

export const assetById = Object.fromEntries(catalog.map((a) => [a.id, a])) as Record<AssetId, CatalogAsset>;

export function isAssetId(value: unknown): value is AssetId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(assetById, value);
}
