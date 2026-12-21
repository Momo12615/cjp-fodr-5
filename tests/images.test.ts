import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { dimensions } from "../src/lib/images";

const DOSSIER = path.join(__dirname, "..", "public", "fodr-4");

describe("dimensions", () => {
  it("lit les dimensions des photos JPEG de FODR-4 (comparées à ImageMagick)", () => {
    const fichiers = readdirSync(DOSSIER).filter((f) => f.endsWith(".jpg")).slice(0, 6);
    expect(fichiers.length).toBeGreaterThan(0);
    for (const f of fichiers) {
      const attendu = execFileSync("identify", ["-format", "%w %h", path.join(DOSSIER, f)]).toString().split(" ").map(Number);
      expect(dimensions(readFileSync(path.join(DOSSIER, f)))).toEqual({ largeur: attendu[0], hauteur: attendu[1] });
    }
  });

  it("lit un PNG (logo officiel : 467 × 534)", () => {
    const logo = readFileSync(path.join(__dirname, "..", "public", "logo.png"));
    expect(dimensions(logo)).toEqual({ largeur: 467, hauteur: 534 });
  });

  it("lit un WebP et renvoie null pour un format inconnu", () => {
    const webp = readFileSync(path.join(__dirname, "..", "public", "images", "sow.webp"));
    expect(dimensions(webp)).toEqual({ largeur: 360, hauteur: 360 });
    expect(dimensions(Buffer.from("<svg></svg>"))).toBeNull();
  });
});
