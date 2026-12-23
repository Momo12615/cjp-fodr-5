import { describe, expect, it } from "vitest";

import { analyserLogo } from "../src/lib/analyseLogo";

/** Image l × h remplie d'une couleur, avec un rectangle coloré [x, y, l, h]. */
function image(l: number, h: number, fond: number[], dessin: [number, number, number, number], couleur = [220, 30, 40, 255]) {
  const p = new Uint8ClampedArray(l * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const dedans = x >= dessin[0] && x < dessin[0] + dessin[2] && y >= dessin[1] && y < dessin[1] + dessin[3];
      p.set(dedans ? couleur : fond, (y * l + x) * 4);
    }
  return p;
}

describe("analyse des logos", () => {
  it("rogne les bandes noires puis le blanc autour du dessin (miniature de vidéo)", () => {
    const p = image(100, 80, [255, 255, 255, 255], [40, 30, 20, 20]);
    for (let y = 0; y < 80; y++) if (y < 10 || y >= 70) for (let x = 0; x < 100; x++) p.set([0, 0, 0, 255], (y * 100 + x) * 4);
    const a = analyserLogo(p, 100, 80);
    expect(a.transparent).toBe(false);
    expect(a.x).toBeGreaterThanOrEqual(38);
    expect(a.x).toBeLessThanOrEqual(40);
    expect(a.largeur).toBeLessThanOrEqual(24);
    expect(a.y).toBeGreaterThanOrEqual(28);
    expect(a.hauteur).toBeLessThanOrEqual(24);
  });
  it("rogne aussi la ligne grise née du lissage entre bande noire et fond blanc", () => {
    const p = image(100, 80, [255, 255, 255, 255], [40, 30, 20, 20]);
    for (let x = 0; x < 100; x++) {
      for (let y = 0; y < 10; y++) p.set([0, 0, 0, 255], (y * 100 + x) * 4);
      p.set([128, 128, 128, 255], (10 * 100 + x) * 4); // transition grise
    }
    const a = analyserLogo(p, 100, 80);
    expect(a.y).toBeGreaterThanOrEqual(28);
  });
  it("repère un fond transparent et rogne ses marges", () => {
    const a = analyserLogo(image(60, 60, [0, 0, 0, 0], [10, 20, 40, 20]), 60, 60);
    expect(a.transparent).toBe(true);
    expect(a.largeur).toBeLessThanOrEqual(43);
    expect(a.hauteur).toBeLessThanOrEqual(23);
  });
  it("garde l'image entière si elle n'a pas de bande unie", () => {
    const a = analyserLogo(image(30, 20, [120, 60, 200, 255], [0, 0, 1, 1]), 30, 20);
    expect(a).toEqual({ x: 0, y: 0, largeur: 30, hauteur: 20, transparent: false });
  });
});
