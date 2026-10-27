import type {RenderQuality} from "./AquariumAtmosphere";
import type {WaterMood} from "../state/design";

/** A deliberately bounded art-direction profile, not measured light or PAR.
 * It changes only the illustrative studio renderer; never design JSON,
 * equipment selection, fish compatibility, or manufacturer specifications.
 */
export interface StudioLightProfile {
  hemisphere:number;
  key:number;
  fill:number;
  tankAccent:number;
  exposure:number;
  keyTint:number;
  fillTint:number;
  tankTint:number;
}
const COLORS:Readonly<Record<WaterMood,Readonly<Pick<StudioLightProfile,
  "keyTint"|"fillTint"|"tankTint">>>>={
  natural:{keyTint:0xffe7d3,fillTint:0xd9f2ee,tankTint:0xb5eddf},
  evening:{keyTint:0xffdfd0,fillTint:0xbbd7f8,tankTint:0x89bce7},
  marine:{keyTint:0xffebdd,fillTint:0xb9e7f1,tankTint:0x88dcec}
};
export function studioLightProfile(
  mood:WaterMood,lightPercent:number,quality:RenderQuality
):StudioLightProfile{
  if(!Object.hasOwn(COLORS,mood) || !["balanced","high"].includes(quality) ||
     !Number.isFinite(lightPercent) || lightPercent<25 || lightPercent>100)
    throw Error("Invalid conceptual aquarium studio lighting input");
  const t=(lightPercent-25)/75;
  const immersive=quality==="high";
  const moodLift=mood==="evening"?.92:mood==="marine"?.96:1;
  return {
    hemisphere:(.93+.29*t)*moodLift,
    key:(1.24+.48*t)*(immersive?1:.96),
    fill:(.56+.17*t)*(mood==="evening"?1.14:1),
    tankAccent:(3.0+7.0*t)*(mood==="marine"?1.10:1),
    exposure:1.05+.13*t,
    ...COLORS[mood]
  };
}
