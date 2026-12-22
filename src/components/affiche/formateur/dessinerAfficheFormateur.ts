/**
 * Affiche « FORMATION » d'un formateur, modèle paysage (1200 × 1080), d'après l'affiche du FODR,
 * dans la charte CJP : fond clair à facettes, hexagones orange ; en-tête CJP / Université de
 * Labé avec l'édition, le nom du forum et son thème ; « FORMATION » ; photo ronde cerclée
 * d'orange ; dates et lieu à gauche, thème de la formation à droite ; nom et fonction sous la
 * photo ; partenaires et site en bas. Dessinée dans le navigateur.
 */
import { AFFICHE_FORMATEUR } from "@/lib/afficheFormateur";
import { couperLignes, grillePartenaires, tailleQuiTient } from "@/lib/affiche";
import { initiales } from "@/lib/regles-formateurs";

import {
  dessinerImage,
  hasard,
  ORANGE,
  pictoCalendrier,
  pictoLieu,
  police,
  rectArrondi,
  type Ctx,
  type EvenementAffiche,
  type ImageAffiche,
  type RessourcesAffiche,
} from "../outils";

const W = AFFICHE_FORMATEUR.largeur;
const H = AFFICHE_FORMATEUR.hauteur;
const ENCRE = "#1a1a1a";
const GRIS = "#5c5c5c";

export type DonneesAfficheFormateur = {
  /** Thème de la formation (son intitulé) */
  theme: string;
  nom: string;
  fonction: string;
  photo: ImageAffiche | null;
  /** 1 = la photo couvre juste le cercle */
  zoom: number;
  /** -1 (haut de la photo) … 1 (bas) */
  hauteurPhoto: number;
};

/* ---------- Décor ---------- */

function fond(ctx: Ctx) {
  const degrade = ctx.createLinearGradient(0, 0, W, H);
  degrade.addColorStop(0, "#fbfbfb");
  degrade.addColorStop(1, "#ececec");
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, W, H);

  // Facettes claires (comme le fond « low poly » de l'affiche d'origine), identiques à chaque rendu
  const alea = hasard(1605);
  for (let i = 0; i < 36; i++) {
    const x = alea() * W;
    const y = alea() * H;
    const t = 140 + alea() * 260;
    ctx.fillStyle = alea() > 0.5 ? `rgba(255,255,255,${0.35 + alea() * 0.4})` : `rgba(0,0,0,${0.015 + alea() * 0.03})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + t * (alea() - 0.2), y + t * (0.4 + alea() * 0.6));
    ctx.lineTo(x - t * (0.3 + alea() * 0.6), y + t * (alea() - 0.3));
    ctx.closePath();
    ctx.fill();
  }
}

function hexagone(ctx: Ctx, cx: number, cy: number, r: number, couleur: string) {
  ctx.fillStyle = couleur;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Texte centré sur une largeur donnée, réduit pour tenir. */
function centreQuiTient(ctx: Ctx, r: RessourcesAffiche, texte: string, x: number, y: number, largeur: number, graisse: number, max: number, min: number, espacement = 0) {
  const taille = tailleQuiTient((t) => (police(ctx, r, graisse, t, espacement), ctx.measureText(texte).width), largeur, max, min);
  police(ctx, r, graisse, taille, espacement);
  ctx.textAlign = "center";
  ctx.fillText(texte, x, y, largeur);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

/* ---------- Blocs ---------- */

function entete(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  dessinerImage(ctx, r.logoCjp, 34, 26, 120, 130);
  dessinerImage(ctx, r.universite, W - 250, 52, 210, 78);
  const largeur = W - 2 * 290;

  ctx.fillStyle = ORANGE;
  centreQuiTient(ctx, r, `${e.edition.toUpperCase()} · ${e.code}`, W / 2, 62, largeur, 600, 22, 16, 6);
  ctx.fillStyle = ENCRE;
  centreQuiTient(ctx, r, e.nom, W / 2, 106, largeur, 800, 38, 24);

  // Pastille du thème de l'événement
  police(ctx, r, 800, 20, 2);
  const theme = e.theme.toUpperCase();
  const l = Math.min(ctx.measureText(theme).width + 56, largeur);
  ctx.fillStyle = "#111111";
  rectArrondi(ctx, (W - l) / 2, 124, l, 42, 21);
  ctx.fill();
  ctx.fillStyle = ORANGE;
  ctx.textAlign = "center";
  ctx.fillText(theme, W / 2, 152, l - 40);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function titre(ctx: Ctx, r: RessourcesAffiche) {
  ctx.textAlign = "center";
  police(ctx, r, 800, 104, 2);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.fillText("FORMATION", W / 2 + 4, 292 + 5);
  const degrade = ctx.createLinearGradient(0, 210, 0, 292);
  degrade.addColorStop(0, "#ffb300");
  degrade.addColorStop(1, ORANGE);
  ctx.fillStyle = degrade;
  ctx.fillText("FORMATION", W / 2, 292);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

const CERCLE = { cx: W / 2, cy: 512, r: 165 };

function photo(ctx: Ctx, r: RessourcesAffiche, d: DonneesAfficheFormateur) {
  const { cx, cy, r: rayon } = CERCLE;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.18)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon + 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, rayon + 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
  ctx.clip();
  if (d.photo) {
    const cote = rayon * 2;
    const e = Math.max(cote / d.photo.largeur, cote / d.photo.hauteur) * d.zoom;
    const l = d.photo.largeur * e;
    const h = d.photo.hauteur * e;
    const margeY = (h - cote) / 2;
    // hauteurPhoto -1 : haut de la photo contre le haut du cercle ; 1 : bas contre le bas
    ctx.drawImage(d.photo.image, cx - l / 2, cy - h / 2 - margeY * d.hauteurPhoto, l, h);
  } else {
    const degrade = ctx.createLinearGradient(cx, cy - rayon, cx, cy + rayon);
    degrade.addColorStop(0, "#2a2a2a");
    degrade.addColorStop(1, "#0c0c0c");
    ctx.fillStyle = degrade;
    ctx.fillRect(cx - rayon, cy - rayon, rayon * 2, rayon * 2);
    ctx.fillStyle = ORANGE;
    ctx.textAlign = "center";
    police(ctx, r, 800, 120);
    ctx.fillText(initiales(d.nom || "?"), cx, cy + 42);
  }
  ctx.restore();
}

/** Dates (« Vendredi 7 – samedi 8 » / « MAI 2027 ») puis lieu (« Université de Labé » / « LABÉ · GUINÉE »). */
function colonneGauche(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  const x = 195;
  const largeur = 300;
  pictoCalendrier(ctx, x - 22, 388, ORANGE);
  ctx.fillStyle = ENCRE;
  police(ctx, r, 800, 30);
  ctx.textAlign = "center";
  // Trop long sur une ligne : on coupe après le tiret (« Vendredi 7 – » / « samedi 8 »), jamais au milieu
  const morceaux = e.jours.split(/\s+–\s+/);
  const jours =
    ctx.measureText(e.jours).width <= largeur || morceaux.length !== 2 ? [e.jours] : [`${morceaux[0]} –`, morceaux[1]];
  jours.forEach((l, i) => ctx.fillText(l, x, 476 + i * 36, largeur));
  let y = 476 + (jours.length - 1) * 36 + 34;
  ctx.fillStyle = ORANGE;
  centreQuiTient(ctx, r, e.mois.toUpperCase(), x, y, largeur, 800, 22, 16, 4);

  y += 46;
  pictoLieu(ctx, x - 22, y, ORANGE, "#f4f4f4");
  ctx.fillStyle = ENCRE;
  police(ctx, r, 700, 28);
  ctx.textAlign = "center";
  const lieu = couperLignes(e.lieu, (t) => ctx.measureText(t).width, largeur, 2);
  lieu.forEach((l, i) => ctx.fillText(l, x, y + 88 + i * 34));
  ctx.fillStyle = ORANGE;
  centreQuiTient(ctx, r, "LABÉ · GUINÉE", x, y + 88 + (lieu.length - 1) * 34 + 32, largeur, 800, 20, 16, 4);
}

function colonneDroite(ctx: Ctx, r: RessourcesAffiche, d: DonneesAfficheFormateur) {
  const x = W - 195;
  ctx.textAlign = "center";
  ctx.fillStyle = ENCRE;
  police(ctx, r, 800, 40);
  ctx.fillText("Thème", x, 432);
  ctx.fillStyle = ORANGE;
  rectArrondi(ctx, x - 26, 448, 52, 5, 3);
  ctx.fill();

  ctx.fillStyle = "#333333";
  let taille = 30;
  let lignes: string[] = [];
  for (; taille >= 20; taille -= 2) {
    police(ctx, r, 400, taille);
    lignes = couperLignes(d.theme, (t) => ctx.measureText(t).width, 330, 6);
    if (lignes.length <= 5) break;
  }
  const pas = taille * 1.3;
  lignes.slice(0, 6).forEach((l, i) => ctx.fillText(l, x, 508 + i * pas));
}

function identite(ctx: Ctx, r: RessourcesAffiche, d: DonneesAfficheFormateur) {
  ctx.fillStyle = ENCRE;
  centreQuiTient(ctx, r, d.nom || "Nom du formateur", W / 2, 750, 640, 800, 46, 28);
  if (d.fonction) {
    ctx.fillStyle = GRIS;
    centreQuiTient(ctx, r, d.fonction, W / 2, 792, 640, 600, 30, 20);
  }
}

function partenaires(ctx: Ctx, r: RessourcesAffiche) {
  const n = r.partenaires.length;
  if (n === 0) return;
  ctx.fillStyle = ORANGE;
  centreQuiTient(ctx, r, "NOS PARTENAIRES", W / 2, 846, 600, 600, 22, 18, 8);
  const zone = { x: 52, y: 872, l: W - 104, h: 136 };
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.shadowColor = "rgba(0,0,0,0.06)";
  ctx.shadowBlur = 20;
  rectArrondi(ctx, zone.x - 16, zone.y - 12, zone.l + 32, zone.h + 24, 22);
  ctx.fill();
  ctx.restore();
  const cases = grillePartenaires(n, zone, n > 16 ? 6 : 12);
  r.partenaires.forEach((p, i) => {
    const c = cases[i];
    const m = c.l * 0.07;
    dessinerImage(ctx, p, c.x + m, c.y + m, c.l - m * 2, c.h - m * 2);
  });
}

function pied(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, H - 8, W, 8);
  ctx.fillStyle = GRIS;
  centreQuiTient(ctx, r, e.site, W / 2, H - 30, 600, 600, 24, 18, 2);
}

/** Dessine l'affiche paysage complète sur un canevas de 1200 × 1080. */
export function dessinerAfficheFormateur(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAfficheFormateur) {
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";
  fond(ctx);
  // Hexagones orange : grand à droite (coupé par le bord), petits en contrepoint
  hexagone(ctx, W + 10, 300, 150, ORANGE);
  hexagone(ctx, W - 118, 176, 26, "rgba(255,152,0,0.35)");
  hexagone(ctx, 40, 800, 46, "rgba(255,152,0,0.22)");
  entete(ctx, r, e);
  titre(ctx, r);
  colonneGauche(ctx, r, e);
  colonneDroite(ctx, r, d);
  photo(ctx, r, d);
  identite(ctx, r, d);
  partenaires(ctx, r);
  pied(ctx, r, e);
  ctx.restore();
}
