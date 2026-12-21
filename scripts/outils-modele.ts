/**
 * Outils communs aux scripts qui construisent les modèles de certificat
 * (construire-modele-cjp.ts, construire-modele-fodr5.ts).
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import fontkit from "@pdf-lib/fontkit";
import { PDFDict, PDFDocument, PDFName, rgb, type PDFEmbeddedPage, type PDFFont, type PDFPage, type RGB } from "pdf-lib";

export const RACINE = process.cwd();
export const L = 841.92;
export const H = 595.32;

export const ORANGE = rgb(1, 0x98 / 255, 0);
export const NOIR = rgb(0.067, 0.067, 0.067);
export const GRIS = rgb(0.45, 0.45, 0.45);
export const BLANC = rgb(1, 1, 1);

/** Ordonnée pdf-lib (origine en bas) à partir d'une distance au haut de la page. */
export const y = (depuisLeHaut: number) => H - depuisLeHaut;

export type Polices = { regular: PDFFont; semi: PDFFont; extra: PDFFont };

/** Nouveau document A4 paysage avec les polices Outfit (scripts/polices, licence OFL). */
export async function nouveauModele(): Promise<{ doc: PDFDocument; page: PDFPage; polices: Polices }> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [regular, semi, extra] = await Promise.all(
    ["Outfit-Regular.ttf", "Outfit-SemiBold.ttf", "Outfit-ExtraBold.ttf"].map(async (f) =>
      doc.embedFont(await readFile(path.join(RACINE, "scripts", "polices", f)), { subset: true }),
    ),
  );
  return { doc, page: doc.addPage([L, H]), polices: { regular, semi, extra } };
}

export type ElementsOfficiels = {
  universite: PDFEmbeddedPage; // 122 × 36
  logoCjp: PDFEmbeddedPage; // 85 × 84
  president: PDFEmbeddedPage; // 88 × 98
  chef: PDFEmbeddedPage; // 149 × 115
};

/**
 * Logos, signatures et tampon du modèle classique, en vectoriel et sans son image de fond.
 * Une seule intégration pour les quatre zones : les ressources ne sont copiées qu'une fois.
 */
export async function elementsOfficiels(doc: PDFDocument): Promise<ElementsOfficiels> {
  const classique = await PDFDocument.load(await readFile(path.join(RACINE, "assets", "modele", "certificat-vierge.pdf")));
  const page = classique.getPage(0);
  const xobjets = page.node.Resources()!.lookup(PDFName.of("XObject"), PDFDict);
  const ctx = classique.context;
  const masque = ctx.register(
    ctx.stream(new Uint8Array([0]), { Type: "XObject", Subtype: "Image", Width: 1, Height: 1, ColorSpace: "DeviceGray", BitsPerComponent: 8 }),
  );
  const transparent = ctx.register(
    ctx.stream(new Uint8Array([255, 255, 255]), {
      Type: "XObject",
      Subtype: "Image",
      Width: 1,
      Height: 1,
      ColorSpace: "DeviceRGB",
      BitsPerComponent: 8,
      SMask: masque,
    }),
  );
  xobjets.set(PDFName.of("Im1"), transparent); // image de fond du modèle classique
  xobjets.set(PDFName.of("fzImg0"), transparent);

  // Zones (gauche, haut, droite, bas), mesurées depuis le haut de la page.
  const zone = (g: number, h: number, d: number, b: number) => ({ left: g, bottom: y(b), right: d, top: y(h) });
  const [universite, logoCjp, president, chef] = await doc.embedPages(
    [page, page, page, page],
    [zone(275, 84, 397, 120), zone(682, 63, 767, 147), zone(83, 431, 171, 529), zone(426, 426, 575, 541)],
  );
  return { universite, logoCjp, president, chef };
}

/** Texte avec espacement des lettres, centré sur cx (ou aligné à gauche sur x). Renvoie sa largeur. */
export function texteEspace(
  page: PDFPage,
  texte: string,
  o: {
    police: PDFFont;
    taille: number;
    espace: number;
    ligne: number;
    cx?: number;
    x?: number;
    couleur: RGB;
    opacite?: number;
  },
): number {
  const largeurs = [...texte].map((c) => o.police.widthOfTextAtSize(c, o.taille));
  const total = largeurs.reduce((a, b) => a + b, 0) + o.espace * (largeurs.length - 1);
  let x = o.cx !== undefined ? o.cx - total / 2 : (o.x ?? 0);
  [...texte].forEach((c, i) => {
    page.drawText(c, { x, y: y(o.ligne), size: o.taille, font: o.police, color: o.couleur, opacity: o.opacite });
    x += largeurs[i] + o.espace;
  });
  return total;
}

/** Piste de circuit : segments reliant des points (x, depuis le haut), pastilles aux extrémités. */
export function piste(page: PDFPage, points: [number, number][], couleur: RGB, opacite = 0.45, epaisseur = 1.1) {
  for (let i = 1; i < points.length; i++) {
    const [x1, h1] = points[i - 1];
    const [x2, h2] = points[i];
    page.drawLine({ start: { x: x1, y: y(h1) }, end: { x: x2, y: y(h2) }, thickness: epaisseur, color: couleur, opacity: opacite });
  }
  const [xf, hf] = points[points.length - 1];
  page.drawCircle({ x: xf, y: y(hf), size: 2.6, borderColor: couleur, borderWidth: epaisseur, borderOpacity: opacite });
  const [xd, hd] = points[0];
  page.drawCircle({ x: xd, y: y(hd), size: 1.6, color: couleur, opacity: opacite });
}

export async function enregistrer(doc: PDFDocument, titre: string, fichier: string) {
  doc.setTitle(`Modèle de certificat – ${titre}`);
  doc.setAuthor("C.J.P");
  doc.setCreator("Plateforme des certificats C.J.P");
  doc.setProducer("Plateforme des certificats C.J.P");
  const sortie = path.join(RACINE, "assets", "modele", fichier);
  await writeFile(sortie, await doc.save());
  console.log(`Modèle écrit : ${path.relative(RACINE, sortie)}`);
}
