import type {WaterMood} from "../state/design";

/** Quiet, charcoal-toned exhibition room for the 3D *concept* viewer.
 * All colours are authored in-source; no supplier photographs or external media.
 * The environment is presentation-only, not a measured installation preview.
 */
export interface GalleryStudioPalette {
  background:number;
  fog:number;
  wall:number;
  floor:number;
}
const PALETTES:Readonly<Record<WaterMood,Readonly<GalleryStudioPalette>>>=Object.freeze({
  natural:Object.freeze({background:0x11292c,fog:0x11292c,wall:0x1c3637,floor:0x273d3b}),
  evening:Object.freeze({background:0x111f30,fog:0x111f30,wall:0x1e3044,floor:0x293b4b}),
  marine:Object.freeze({background:0x102b37,fog:0x102b37,wall:0x1b3a47,floor:0x284650})
});
export function galleryStudioPalette(mood:WaterMood):Readonly<GalleryStudioPalette>{
  if(!Object.hasOwn(PALETTES,mood))throw Error("Unknown conceptual gallery mood");
  return PALETTES[mood];
}
