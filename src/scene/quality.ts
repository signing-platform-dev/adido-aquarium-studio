import type { RenderQuality } from "./AquariumAtmosphere";
export type DeviceHints={hardwareConcurrency?:number;deviceMemory?:number;coarsePointer:boolean;reducedMotion:boolean};
export type RenderProfile={pixelRatioCap:number;shadowResolution:number;pebbles:number;
  transmission:number;glassOpacity:number;glassRoughness:number;reflectionEnv:boolean;
  particleScale:number};
/** Conservative visual tiers. These are budgets, not claims about measured phone FPS. */
export const PROFILES:Record<RenderQuality,RenderProfile>={
  balanced:{pixelRatioCap:1.08,shadowResolution:512,pebbles:68,transmission:0,
    glassOpacity:.12,glassRoughness:.065,reflectionEnv:false,particleScale:.55},
  high:{pixelRatioCap:1.55,shadowResolution:1024,pebbles:135,transmission:.78,
    glassOpacity:1,glassRoughness:.029,reflectionEnv:true,particleScale:1}
};
export function initialRenderQuality(hints:DeviceHints):RenderQuality{
  const cores=hints.hardwareConcurrency??4;
  const mem=hints.deviceMemory??4;
  if(hints.coarsePointer||hints.reducedMotion||cores<=4||mem<=3)return "balanced";
  return "high";
}
export function renderProfile(quality:RenderQuality):RenderProfile{
  return PROFILES[quality];
}
