import { describe, expect, it } from "vitest";

import { analyserPhoto, TAILLE_MAX_PHOTO } from "../src/lib/photos";

/** PNG minimal : signature + en-tête IHDR (largeur, hauteur). */
function png(l: number, h: number): Uint8Array {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(l, 16);
  b.writeUInt32BE(h, 20);
  return new Uint8Array(b);
}

describe("analyserPhoto", () => {
  it("accepte un PNG et lit ses dimensions", () => {
    const r = analyserPhoto(png(800, 600));
    expect(r).toEqual({ ok: true, photo: { type: "image/png", extension: "png", largeur: 800, hauteur: 600 } });
  });

  it("refuse un fichier vide ou trop lourd", () => {
    expect(analyserPhoto(new Uint8Array())).toMatchObject({ ok: false });
    expect(analyserPhoto(new Uint8Array(TAILLE_MAX_PHOTO + 1))).toMatchObject({ ok: false, erreur: "La photo dépasse 1 Mo." });
  });

  it("refuse un SVG et un fichier quelconque", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
    expect(analyserPhoto(svg)).toMatchObject({ ok: false });
    expect(analyserPhoto(new TextEncoder().encode("bonjour"))).toMatchObject({ ok: false });
  });
});
