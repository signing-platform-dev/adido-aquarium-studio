import {MAX_PLACEMENTS} from "./limits";
import { isAssetId, type AssetId } from "../catalog";

export const DESIGN_VERSION = 3;
export type AquariumFamily = "compact" | "statement" | "integrated";
export type CanopyStyle = "open" | "slim" | "hood";
export type WaterMood = "natural" | "evening" | "marine";

export interface Placement {
  id: string;
  assetId: AssetId;
  /** Normalised position: both X and Z are within [-1, 1]. */
  x: number;
  z: number;
  rotationY: number;
  scale: number;
}

export interface AquariumOptions {
  waterSystem: "undecided" | "freshwater" | "marine";
  standType: "metal" | "cabinet";
  finish: "black" | "oak" | "walnut" | "ivory" | "marble" | "graphite";
  filtration: "undecided" | "internal" | "canister" | "sump";
  lighting: "standard" | "planted" | "reef";
  services: "quote" | "delivery" | "installation";
  snapCm: 0 | 2 | 5 | 10;
}
export const DEFAULT_OPTIONS: AquariumOptions = {
  // First-time showroom visitors see furniture, not a bare utilitarian stand.
  // Saved drafts retain their chosen stand and finish without migration.
  waterSystem: "undecided", standType: "cabinet", finish: "walnut",
  filtration: "undecided", lighting: "standard", services: "quote", snapCm: 5
};
export interface AquariumDesign {
  version: typeof DESIGN_VERSION;
  structure: {family: AquariumFamily; canopy: CanopyStyle};
  widthCm: number;
  depthCm: number;
  heightCm: number;
  mood: WaterMood;
  light: number;
  placements: Placement[];
  options: AquariumOptions;
}

export const DEFAULT_DESIGN: AquariumDesign = {
  version: DESIGN_VERSION, structure:{family:"statement",canopy:"slim"}, widthCm: 100, depthCm: 45, heightCm: 50,
  mood: "natural", light: 70, placements: [], options: { ...DEFAULT_OPTIONS }
};

export function cloneDesign(design: AquariumDesign): AquariumDesign {
  return { ...design, structure:{...design.structure}, options: { ...design.options }, placements: design.placements.map((p) => ({ ...p })) };
}
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
export function externalVolumeLitres(design: Pick<AquariumDesign, "widthCm" | "depthCm" | "heightCm">): number {
  return Math.round((design.widthCm * design.depthCm * design.heightCm) / 1000);
}
export function makePlacement(assetId: AssetId, id: string, x = 0, z = 0): Placement {
  return { id, assetId, x: clamp(x, -1, 1), z: clamp(z, -1, 1), rotationY: 0, scale: 1 };
}
export function validateDesign(raw: unknown): AquariumDesign | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  // Local v1/v2 saves are migrated to v3 without discarding the user's aquascape.
  if (![1, 2, DESIGN_VERSION].includes(data.version as number)) return null;
  if (!["natural", "evening", "marine"].includes(String(data.mood))) return null;
  const inRange = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (!inRange(data.widthCm, 60, 200) || !inRange(data.depthCm, 30, 80) || !inRange(data.heightCm, 35, 80) || !inRange(data.light, 25, 100)) return null;
  if (!Array.isArray(data.placements) || data.placements.length > MAX_PLACEMENTS) return null;
  const ids = new Set<string>();
  const placements: Placement[] = [];
  for (const p of data.placements) {
    if (!p || typeof p !== "object") return null;
    if (typeof p.id !== "string" || p.id.length > 80 || !p.id || ids.has(p.id) || !isAssetId(p.assetId)) return null;
    if (!inRange(p.x, -1, 1) || !inRange(p.z, -1, 1) || !inRange(p.rotationY, -Math.PI * 200, Math.PI * 200) || !inRange(p.scale, 0.25, 3)) return null;
    ids.add(p.id);
    placements.push({ id: p.id, assetId: p.assetId, x: p.x, z: p.z, rotationY: p.rotationY, scale: p.scale });
  }
  let options: AquariumOptions = { ...DEFAULT_OPTIONS };
  if (data.version === 2 || data.version === DESIGN_VERSION) {
    if (!data.options || typeof data.options !== "object") return null;
    const incoming = data.options as Record<string, unknown>;
    const allowed = {
      waterSystem: ["undecided", "freshwater", "marine"],
      standType: ["metal", "cabinet"], finish: data.version === 2 ? ["black", "oak", "walnut"] : ["black","oak","walnut","ivory","marble","graphite"],
      filtration: ["undecided", "internal", "canister", "sump"],
      lighting: ["standard", "planted", "reef"],
      services: ["quote", "delivery", "installation"],
      snapCm: [0, 2, 5, 10]
    } as const;
    for (const key of Object.keys(allowed) as Array<keyof AquariumOptions>) {
      if (!(allowed[key] as readonly unknown[]).includes(incoming[key])) return null;
    }
    options = incoming as unknown as AquariumOptions;
  }
  let structure: AquariumDesign["structure"] = {family:"statement",canopy:"slim"};
  if (data.version === DESIGN_VERSION) {
    if (!data.structure || typeof data.structure!=="object") return null;
    const rawStructure=data.structure as Record<string,unknown>;
    if (!["compact","statement","integrated"].includes(String(rawStructure.family)) ||
        !["open","slim","hood"].includes(String(rawStructure.canopy))) return null;
    structure={family:rawStructure.family as AquariumFamily,canopy:rawStructure.canopy as CanopyStyle};
  }
  return {
    version: DESIGN_VERSION, structure, options, widthCm: data.widthCm as number, depthCm: data.depthCm as number,
    heightCm: data.heightCm as number, light: data.light as number, mood: data.mood as WaterMood,
    placements
  };
}

export const STORAGE_KEY = "adido-aquarium-design-v1";
export function loadDesign(storage?: Pick<Storage, "getItem">): AquariumDesign {
  try {
    const store = storage ?? window.localStorage;
    return validateDesign(JSON.parse(store.getItem(STORAGE_KEY) || "null")) ?? cloneDesign(DEFAULT_DESIGN);
  } catch {
    return cloneDesign(DEFAULT_DESIGN);
  }
}
export function saveDesign(design: AquariumDesign, storage?: Pick<Storage, "setItem">): boolean {
  try { (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(design)); return true; }
  catch { return false; }
}

export class DesignHistory {
  private past: AquariumDesign[] = [];
  private future: AquariumDesign[] = [];
  constructor(private readonly capacity = 50) {}
  record(snapshot: AquariumDesign): void {
    this.past.push(cloneDesign(snapshot));
    if (this.past.length > this.capacity) this.past.shift();
    this.future = [];
  }
  undo(current: AquariumDesign): AquariumDesign | null {
    const previous = this.past.pop();
    if (!previous) return null;
    this.future.push(cloneDesign(current));
    return cloneDesign(previous);
  }
  redo(current: AquariumDesign): AquariumDesign | null {
    const next = this.future.pop();
    if (!next) return null;
    this.past.push(cloneDesign(current));
    return cloneDesign(next);
  }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }
  clear(): void { this.past = []; this.future = []; }
}
