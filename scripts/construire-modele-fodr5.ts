/**
 * Construit le modèle « FODR-5 · IA & Développement durable » : assets/modele/certificat-fodr5.pdf
 *
 *   npm run modele:fodr5
 *
 * Thème de l'édition (lu dans src/lib/site.ts, EVENEMENT) : une feuille dont les nervures
 * sont des pistes de circuit (l'IA au service de l'environnement), un réseau de neurones
 * très pâle en fond, des vagues (eau, climat) et un sceau FODR-5. Vert dominant, accents
 * orange de la charte CJP, police Outfit. Logos, signatures et tampon officiels repris du
 * modèle classique.
 *
 * Même gabarit que le modèle classique (decalageX = 0) : nom vers 250–320 pt depuis le haut,
 * paragraphe 340–415, QR code x 309–392 / 436–530. Rien d'opaque dans ces zones.
 */
import { degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { EVENEMENT } from "../src/lib/site";

import { BLANC, elementsOfficiels, enregistrer, GRIS, H, L, nouveauModele, ORANGE, piste, texteEspace, y } from "./outils-modele";

const VERT_FONCE = rgb(0.043, 0.239, 0.169); // #0b3d2b
const VERT = rgb(0.18, 0.49, 0.196); // #2e7d32
const VERT_CLAIR = rgb(0.4, 0.733, 0.416); // #66bb6a
const TEAL = rgb(0, 0.537, 0.482); // #00897b

const AXE = 424;
const QR_CENTRE = 309.5 + 41;

/** Chemin SVG en coordonnées « depuis le haut » de la page. */
function chemin(page: PDFPage, d: string, o: Parameters<PDFPage["drawSvgPath"]>[1] = {}) {
  page.drawSvgPath(d, { x: 0, y: H, ...o });
}

/** Rectangle à coins arrondis (x, haut, largeur, hauteur, rayon). */
function arrondi(x: number, h: number, l: number, ht: number, r: number): string {
  return `M ${x + r} ${h} H ${x + l - r} A ${r} ${r} 0 0 1 ${x + l} ${h + r} V ${h + ht - r} A ${r} ${r} 0 0 1 ${x + l - r} ${h + ht} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${h + ht - r} V ${h + r} A ${r} ${r} 0 0 1 ${x + r} ${h} Z`;
}

/**
 * Texte disposé sur un cercle (centre cx, ch depuis le haut), lisible de gauche à droite :
 * en haut, les lettres pointent vers l'extérieur ; en bas, vers le centre. r = rayon de la ligne de base.
 */
function texteCirculaire(
  page: PDFPage,
  texte: string,
  cx: number,
  ch: number,
  r: number,
  police: PDFFont,
  taille: number,
  couleur = VERT_FONCE,
  arc: "haut" | "bas" = "haut",
) {
  const espace = 0.9;
  const largeurs = [...texte].map((c) => police.widthOfTextAtSize(c, taille));
  const total = (largeurs.reduce((a, b) => a + b, 0) + espace * (largeurs.length - 1)) / r;
  let angle = -total / 2;
  const cy = y(ch);
  [...texte].forEach((c, i) => {
    const w = largeurs[i];
    const a = angle + w / 2 / r; // angle du milieu de la lettre
    // Haut : point (sin a, cos a), tangente (cos a, -sin a). Bas : point (sin a, -cos a), tangente (cos a, sin a).
    const [px, py, tx, ty, rot] =
      arc === "haut"
        ? [cx + r * Math.sin(a), cy + r * Math.cos(a), Math.cos(a), -Math.sin(a), -a]
        : [cx + r * Math.sin(a), cy - r * Math.cos(a), Math.cos(a), Math.sin(a), a];
    page.drawText(c, {
      x: px - (w / 2) * tx,
      y: py - (w / 2) * ty,
      size: taille,
      font: police,
      color: couleur,
      rotate: degrees((rot * 180) / Math.PI),
    });
    angle += (w + espace) / r;
  });
}

type Point = [number, number];

/**
 * Feuille dont la nervure et les veines sont des pistes de circuit (l'IA au service de la nature).
 * Coordonnées locales (boîte 114 × 200), placées en (ox, oh depuis le haut) à l'échelle e.
 */
function feuilleCircuit(page: PDFPage, ox: number, oh: number, e: number) {
  const p = (pts: Point[]): Point[] => pts.map(([x, h]) => [ox + x * e, oh + h * e]);
  page.drawSvgPath("M 34 200 C 0 112 52 22 100 0 C 114 80 84 172 34 200 Z", {
    x: ox,
    y: y(oh),
    scale: e,
    color: VERT_CLAIR,
    opacity: 0.16,
    borderColor: VERT,
    borderWidth: 1.2,
    borderOpacity: 0.7,
  });
  piste(page, p([[36, 196], [56, 136], [76, 76], [96, 10]]), VERT, 0.75, 1.2);
  piste(page, p([[62, 118], [62, 100], [51, 89]]), VERT, 0.6);
  piste(page, p([[69, 97], [82, 97], [88, 88]]), VERT, 0.6);
  piste(page, p([[50, 154], [39, 143]]), VERT, 0.6);
  piste(page, p([[56, 136], [72, 136], [78, 128]]), ORANGE, 0.8);
  piste(page, p([[82, 58], [90, 50]]), VERT, 0.6);
  piste(page, p([[76, 76], [64, 64], [64, 52]]), ORANGE, 0.8);
}

/** Réseau de neurones très pâle derrière le texte (l'IA). */
function reseauNeurones(page: PDFPage) {
  const couches: [number, number[]][] = [
    [170, [262, 322, 382]],
    [320, [238, 292, 346, 400]],
    [528, [238, 292, 346, 400]],
    [678, [262, 322, 382]],
  ];
  for (let c = 1; c < couches.length; c++) {
    const [x1, ys1] = couches[c - 1];
    const [x2, ys2] = couches[c];
    for (const h1 of ys1)
      for (const h2 of ys2)
        page.drawLine({ start: { x: x1, y: y(h1) }, end: { x: x2, y: y(h2) }, thickness: 0.6, color: TEAL, opacity: 0.07 });
  }
  for (const [x, ys] of couches) for (const h of ys) page.drawCircle({ x, y: y(h), size: 3.4, color: TEAL, opacity: 0.12 });
}

/** Vagues en bas de page (eau, climat). */
function vagues(page: PDFPage) {
  chemin(page, `M 0 566 C 140 552 280 588 420 572 S 700 556 ${L} 570 L ${L} ${H} L 0 ${H} Z`, { color: TEAL, opacity: 0.45 });
  chemin(page, `M 0 578 C 160 564 300 596 450 580 S 720 568 ${L} 581 L ${L} ${H} L 0 ${H} Z`, { color: VERT, opacity: 0.85 });
  chemin(page, `M 0 588 C 200 579 420 598 600 587 S 780 583 ${L} 589 L ${L} ${H} L 0 ${H} Z`, { color: VERT_FONCE });
  chemin(page, `M 0 562 C 140 548 280 584 420 568 S 700 552 ${L} 566`, { borderColor: ORANGE, borderWidth: 1, borderOpacity: 0.8 });
}

/** Sceau rond « FODR-5 ». */
function sceau(page: PDFPage, cx: number, ch: number, polices: { semi: PDFFont; extra: PDFFont }) {
  page.drawCircle({ x: cx, y: y(ch), size: 33, color: BLANC, borderColor: VERT_FONCE, borderWidth: 2 });
  page.drawCircle({ x: cx, y: y(ch), size: 21, borderColor: ORANGE, borderWidth: 0.9 });
  texteCirculaire(page, EVENEMENT.edition.toUpperCase(), cx, ch, 25, polices.semi, 5.2);
  texteCirculaire(page, "UNIVERSITÉ DE LABÉ", cx, ch, 28.5, polices.semi, 4.6, VERT_FONCE, "bas");
  const code = EVENEMENT.code;
  page.drawText(code, {
    x: cx - polices.extra.widthOfTextAtSize(code, 10.5) / 2,
    y: y(ch + 2),
    size: 10.5,
    font: polices.extra,
    color: VERT_FONCE,
  });
  const annee = EVENEMENT.debut.slice(0, 4);
  page.drawText(annee, { x: cx - polices.semi.widthOfTextAtSize(annee, 7) / 2, y: y(ch + 11), size: 7, font: polices.semi, color: ORANGE });
}

/** Coupe un texte en lignes d'au plus `largeur` pt. */
function couper(texte: string, police: PDFFont, taille: number, largeur: number): string[] {
  const lignes: string[] = [];
  let ligne = "";
  for (const mot of texte.split(" ")) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (police.widthOfTextAtSize(essai, taille) > largeur && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

async function main() {
  const { doc, page, polices } = await nouveauModele();
  const { regular, semi, extra } = polices;
  const { universite, logoCjp, president, chef } = await elementsOfficiels(doc);

  // 1. Fond : réseau de neurones pâle, double cadre vert
  reseauNeurones(page);
  page.drawRectangle({ x: 14, y: y(H - 14), width: L - 28, height: H - 28, borderColor: VERT_FONCE, borderWidth: 1.2 });
  page.drawRectangle({ x: 20, y: y(H - 20), width: L - 40, height: H - 40, borderColor: VERT, borderWidth: 0.5, borderOpacity: 0.6 });

  // 2. Feuilles-circuits (grande à droite, petite en haut à gauche), vagues
  feuilleCircuit(page, 726, 402, 0.8); // sa base touche les vagues, loin du paragraphe
  feuilleCircuit(page, 30, 30, 0.42);
  vagues(page);

  // 3. Logos
  page.drawPage(universite, { x: 92, y: y(44 + 36) });
  page.drawPage(logoCjp, { x: 700, y: y(30 + 84) });

  // 4. Titre et thème
  texteEspace(page, "CERTIFICAT", { police: extra, taille: 44, espace: 8, ligne: 132, cx: AXE, couleur: VERT_FONCE });
  const sous = texteEspace(page, "DE FORMATION", { police: semi, taille: 12, espace: 6, ligne: 157, cx: AXE, couleur: ORANGE });
  for (const sens of [-1, 1]) {
    const depart = AXE + sens * (sous / 2 + 12);
    page.drawLine({ start: { x: depart, y: y(153) }, end: { x: depart + sens * 30, y: y(153) }, thickness: 1.3, color: ORANGE });
  }

  // Pastille verte « IA – DÉVELOPPEMENT DURABLE »
  const theme = EVENEMENT.theme.toUpperCase();
  const espaceTheme = 2;
  const largeurTheme =
    [...theme].reduce((a, c) => a + semi.widthOfTextAtSize(c, 9.5), 0) + espaceTheme * (theme.length - 1);
  chemin(page, arrondi(AXE - largeurTheme / 2 - 16, 170, largeurTheme + 32, 20, 10), { color: VERT });
  texteEspace(page, theme, { police: semi, taille: 9.5, espace: espaceTheme, ligne: 183.5, cx: AXE, couleur: BLANC });

  // Sous-thème, petit, sur une ou deux lignes
  const lignes = couper(EVENEMENT.sousTheme, regular, 8.2, 560);
  lignes.forEach((l, i) => {
    page.drawText(l, {
      x: AXE - regular.widthOfTextAtSize(l, 8.2) / 2,
      y: y(205 + i * 11),
      size: 8.2,
      font: regular,
      color: VERT_FONCE,
      opacity: 0.75,
    });
  });

  // 5. Trait sous le nom, petite feuille orange au milieu
  page.drawLine({ start: { x: AXE - 170, y: y(327) }, end: { x: AXE + 170, y: y(327) }, thickness: 1.8, color: VERT });
  chemin(page, `M ${AXE - 9} 327 C ${AXE - 4} 320 ${AXE + 4} 320 ${AXE + 9} 327 C ${AXE + 4} 334 ${AXE - 4} 334 ${AXE - 9} 327 Z`, {
    color: ORANGE,
    borderColor: BLANC,
    borderWidth: 1.5,
  });

  // 6. Sceau, signatures, mention sous le QR code
  sceau(page, 70, 488, polices);
  page.drawPage(president, { x: 128, y: y(438 + 98) });
  page.drawPage(chef, { x: 560, y: y(430 + 115) });
  const mention = "Scannez pour vérifier l'authenticité";
  page.drawText(mention, { x: QR_CENTRE - regular.widthOfTextAtSize(mention, 7) / 2, y: y(544), size: 7, font: regular, color: GRIS });

  await enregistrer(doc, `${EVENEMENT.code} · ${EVENEMENT.theme}`, "certificat-fodr5.pdf");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
