import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {galleryStudioPalette} from "../src/scene/galleryStudioV17";

describe("Stage 40: gallery-style premium visual direction",()=>{
  it("uses distinct restrained room palettes with matching backdrop and fog",()=>{
    const [a,b,c]=["natural","evening","marine"].map(
      mood=>galleryStudioPalette(mood as "natural"|"evening"|"marine")
    );
    expect(new Set([a.background,b.background,c.background]).size).toBe(3);
    for(const p of [a,b,c]){
      expect(p.fog).toBe(p.background);
      for(const key of ["background","fog","wall","floor"] as const){
        const color=p[key];
        expect(Number.isInteger(color)&&color>=0&&color<=0xffffff).toBe(true);
        expect((color>>16)&255).toBeLessThan(90);
        expect((color>>8)&255).toBeLessThan(90);
        expect(color&255).toBeLessThan(90);
      }
    }
  });
  it("rejects unsupported moods; palette is immutable and requires no supplier assets",()=>{
    expect(()=>galleryStudioPalette("invalid" as never)).toThrow();
    expect(Object.isFrozen(galleryStudioPalette("natural"))).toBe(true);
    const source=readFileSync(new URL("../src/scene/galleryStudioV17.ts",import.meta.url),"utf8");
    expect(source).not.toMatch(/https?:\/\//);
    expect(source).not.toContain("fetch(");
  });
  it("uses gallery palette for floor, wall, background and fog rather than hardcoded bright showroom",()=>{
    const scene=readFileSync(new URL("../src/scene/AquariumScene.ts",import.meta.url),"utf8");
    for(const required of [
      "galleryStudioPalette(this.current.mood)",
      "galleryGroundMaterial.color.setHex(gallery.floor)",
      "galleryWallMaterial.color.setHex(gallery.wall)",
      "this.scene.fog?.color.setHex(gallery.fog)",
      "(this.scene.background as THREE.Color).setHex(gallery.background)"
    ])expect(scene).toContain(required);
    expect(scene).not.toContain("0x9ba7a1");
  });
});
