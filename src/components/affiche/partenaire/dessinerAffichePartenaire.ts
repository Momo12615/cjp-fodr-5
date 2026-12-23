/**
 * Affiches « Partenaire », d'après l'affiche partenaire du FODR-4 (fond clair à facettes,
 * hexagones orange, filigrane « #FODR-… ») avec les informations de l'édition en cours :
 * - publication (1200 × 1012) : en-tête CJP / forum / Université de Labé, édition et année,
 *   thème, « Partenaire », logo sur une carte blanche, dates à droite, lieu et activités
 *   dessous, bandeau « Contacts » en bas ;
 * - story (1080 × 1920) : les mêmes blocs, empilés.
 * Avec `mot` (affiche de bienvenue, d'après l'affiche « Bienvenue » du FODR-4) : le mot en grand
 * remplace le titre et le logo, le reste de l'affiche est identique.
 * Dessinées dans le navigateur.
 */
import { couperLignes } from "@/lib/affiche";
import { MODELES_AFFICHE_PARTENAIRE, type ModeleAffichePartenaire } from "@/lib/affichePartenaire";

import { centreQuiTient, fondFacettes, hexagone } from "../decorClair";
import {
  BLANC,
  dessinerImage,
  ORANGE,
  pictoCalendrier,
  pictoEnveloppe,
  pictoLieu,
  pictoTelephone,
  police,
  rectArrondi,
  type Ctx,
  type EvenementAffiche,
  type ImageAffiche,
  type RessourcesAffiche,
} from "../outils";

const ENCRE = "#1a1a1a";
const GRIS = "#5c5c5c";

export type DonneesAffichePartenaire = {
  /** « Partenaire », « Sponsor officiel »… */
  titre: string;
  /** Nom du partenaire (imprimé seulement si le logo manque) */
  nom: string;
  /** Logo déjà rogné ; `transparent` : posé directement sur l'affiche, sans carte blanche */
  logo: (ImageAffiche & { transparent?: boolean }) | null;
  /** « 5ème ÉDITION 2027 » */
  edition: string;
  /** « 7 Mai », « 8 Mai » */
  jours: string[];
  lieu: string;
  activites: readonly string[];
  email: string;
  telephone: string;
  /** Affiche de bienvenue : ce mot en grand à la place du titre et du logo */
  mot?: string;
};

/** Mot d'accueil en grand (« Bienvenue »), centré dans la zone du titre et du logo. */
function grandMot(ctx: Ctx, r: RessourcesAffiche, mot: string, cx: number, yBas: number, largeur: number, max: number, min: number) {
  titreOrange(ctx, r, mot, cx, yBas, largeur, max, min);
}

/* ---------- Petits dessins ---------- */

function degradeOrange(ctx: Ctx, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#ffb300");
  g.addColorStop(1, ORANGE);
  return g;
}

/** Texte en dégradé orange avec une ombre portée légère, centré et réduit pour tenir. */
function titreOrange(ctx: Ctx, r: RessourcesAffiche, texte: string, x: number, y: number, largeur: number, max: number, min: number) {
  ctx.fillStyle = "rgba(0,0,0,0.07)";
  centreQuiTient(ctx, r, texte, x + 3, y + 4, largeur, 800, max, min, 1);
  ctx.fillStyle = degradeOrange(ctx, y - max, y);
  centreQuiTient(ctx, r, texte, x, y, largeur, 800, max, min, 1);
}

/** Filigrane « #FODR-5 » en diagonale, comme sur l'affiche d'origine. */
function filigrane(ctx: Ctx, r: RessourcesAffiche, code: string, x: number, y: number, taille: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((-58 * Math.PI) / 180);
  ctx.fillStyle = "rgba(255,152,0,0.08)";
  police(ctx, r, 800, taille, 6);
  ctx.textAlign = "center";
  ctx.fillText(`#${code}`, 0, taille / 3);
  ctx.restore();
}

/** Pastille noire du thème, texte orange. */
function pastilleTheme(ctx: Ctx, r: RessourcesAffiche, theme: string, cx: number, y: number, largeurMax: number, taille: number) {
  police(ctx, r, 800, taille, 2);
  const texte = theme.toUpperCase();
  const l = Math.min(ctx.measureText(texte).width + taille * 2.8, largeurMax);
  const h = taille * 2.1;
  ctx.fillStyle = "#111111";
  rectArrondi(ctx, cx - l / 2, y, l, h, h / 2);
  ctx.fill();
  ctx.fillStyle = ORANGE;
  ctx.textAlign = "center";
  ctx.fillText(texte, cx, y + h / 2 + taille * 0.36, l - taille * 2);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

/**
 * Logo du partenaire sur une carte blanche (ou son nom, si le logo n'a pas pu être chargé).
 * Logo à fond transparent : pas de carte, il se pose sur l'affiche comme sur l'original, avec
 * juste un voile blanc doux derrière pour rester lisible sur les facettes.
 */
function carteLogo(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffichePartenaire, x: number, y: number, l: number, h: number) {
  if (d.logo?.transparent) {
    // Voile en ellipse inscrite dans le cadre du logo : nul sur les bords, sans arête visible,
    // et sans déborder sur le titre au-dessus
    ctx.save();
    ctx.translate(x + l / 2, y + h / 2);
    ctx.scale(l / h, 1);
    const voile = ctx.createRadialGradient(0, 0, 0, 0, 0, h / 2);
    voile.addColorStop(0, "rgba(255,255,255,0.9)");
    voile.addColorStop(0.6, "rgba(255,255,255,0.6)");
    voile.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = voile;
    ctx.fillRect(-h / 2, -h / 2, h, h);
    ctx.restore();
    const m = Math.min(l, h) * 0.04;
    dessinerImage(ctx, d.logo, x + m, y + m, l - m * 2, h - m * 2);
    return;
  }
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.10)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = BLANC;
  rectArrondi(ctx, x, y, l, h, 30);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = ORANGE;
  rectArrondi(ctx, x + l / 2 - 40, y + h - 6, 80, 6, 3);
  ctx.fill();
  const marge = Math.min(l, h) * 0.12;
  if (d.logo) {
    dessinerImage(ctx, d.logo, x + marge, y + marge, l - marge * 2, h - marge * 2);
  } else {
    ctx.fillStyle = ENCRE;
    police(ctx, r, 800, 52);
    const lignes = couperLignes(d.nom || "Nom du partenaire", (t) => ctx.measureText(t).width, l - marge * 2, 2);
    ctx.textAlign = "center";
    lignes.forEach((ligne, i) => ctx.fillText(ligne, x + l / 2, y + h / 2 + 18 - ((lignes.length - 1) * 60) / 2 + i * 60, l - marge * 2));
  }
}

/** Liste des contacts renseignés (sinon l'adresse du site). */
function contacts(d: DonneesAffichePartenaire, e: EvenementAffiche) {
  const liste: { type: "email" | "telephone" | "site"; texte: string }[] = [];
  if (d.email.trim()) liste.push({ type: "email", texte: d.email.trim() });
  if (d.telephone.trim()) liste.push({ type: "telephone", texte: d.telephone.trim() });
  return liste.length ? liste : [{ type: "site" as const, texte: e.site }];
}

/** Onglet orange « Contacts » à bord biseauté, posé à gauche d'un bandeau clair. */
function ongletContacts(ctx: Ctx, r: RessourcesAffiche, y: number, h: number, largeur: number, W: number, libelle: string) {
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = degradeOrange(ctx, y, y + h);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(largeur, y);
  ctx.lineTo(largeur - h * 0.35, y + h);
  ctx.lineTo(0, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ENCRE;
  police(ctx, r, 800, Math.round(Math.min(h * 0.42, 46)));
  ctx.textAlign = "left";
  ctx.fillText(libelle, 26, y + h / 2 + h * 0.15, largeur - h * 0.35 - 40);
}

function ligneContact(ctx: Ctx, r: RessourcesAffiche, c: { type: string; texte: string }, x: number, yMilieu: number, taille: number, largeur: number) {
  const s = taille * 1.35;
  if (c.type === "email") pictoEnveloppe(ctx, x, yMilieu - s / 2, s);
  else if (c.type === "telephone") pictoTelephone(ctx, x, yMilieu - s / 2, s);
  const decalage = c.type === "site" ? 0 : s + taille * 0.6;
  ctx.fillStyle = "#2a2a2a";
  police(ctx, r, 600, taille);
  ctx.textAlign = "left";
  ctx.fillText(c.texte, x + decalage, yMilieu + taille * 0.36, largeur - decalage);
}

/* ---------- Publication (1200 × 1012) ---------- */

function publication(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffichePartenaire) {
  const { largeur: W, hauteur: H } = MODELES_AFFICHE_PARTENAIRE.publication;
  fondFacettes(ctx, W, H, 2604);
  filigrane(ctx, r, e.code, W * 0.43, H * 0.58, 220);
  hexagone(ctx, W + 30, 180, 150, degradeOrange(ctx, 40, 320));
  hexagone(ctx, W - 132, 300, 22, "rgba(255,152,0,0.35)");
  hexagone(ctx, 36, 690, 44, "rgba(255,152,0,0.2)");

  // En-tête
  dessinerImage(ctx, r.logoCjp, 26, 20, 124, 132);
  dessinerImage(ctx, r.universite, W - 262, 48, 222, 82);
  ctx.fillStyle = ENCRE;
  centreQuiTient(ctx, r, e.nom, W / 2, 98, W - 2 * 290, 800, 38, 24);
  titreOrange(ctx, r, d.edition, W / 2, 206, 760, 76, 48);
  pastilleTheme(ctx, r, e.theme, W / 2, 228, 640, 18);

  // « Partenaire » et logo, ou le mot d'accueil
  if (d.mot !== undefined) grandMot(ctx, r, d.mot.trim() || "Bienvenue", 470, 548, 720, 150, 70);
  else {
    titreOrange(ctx, r, d.titre || "Partenaire", 470, 352, 720, 70, 40);
    carteLogo(ctx, r, d, 110, 380, 720, 240);
  }

  // Dates à droite
  const n = d.jours.length;
  const pas = Math.min(112, 260 / n);
  const haut = 384 + (240 - (n - 1) * pas - 60) / 2;
  d.jours.forEach((jour, i) => {
    const y = haut + i * pas;
    pictoCalendrier(ctx, 880, y, ORANGE);
    ctx.fillStyle = ENCRE;
    police(ctx, r, 800, 36);
    ctx.textAlign = "left";
    ctx.fillText(jour, 944, y + 40, W - 944 - 30);
  });

  // Lieu à gauche, activités à droite
  const cx = 250;
  pictoLieu(ctx, cx - 22, 668, ORANGE, "#f4f4f4");
  ctx.fillStyle = ENCRE;
  police(ctx, r, 800, 30);
  ctx.textAlign = "center";
  const lieu = couperLignes(d.lieu, (t) => ctx.measureText(t).width, 360, 2);
  lieu.forEach((l, i) => ctx.fillText(l, cx, 766 + i * 36));
  ctx.fillStyle = ORANGE;
  centreQuiTient(ctx, r, "LABÉ · GUINÉE", cx, 766 + (lieu.length - 1) * 36 + 34, 360, 800, 18, 14, 4);

  const xa = 560;
  d.activites.forEach((a, i) => {
    const y = 682 + i * 52;
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(xa, y - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2a2a";
    police(ctx, r, 600, 32, 1);
    ctx.textAlign = "left";
    ctx.fillText(a, xa + 26, y, W - xa - 60);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  });

  // Bandeau des contacts
  const liste = contacts(d, e);
  const yb = H - 106;
  ongletContacts(ctx, r, yb, 80, 270, W, liste[0].type === "site" ? "Infos" : "Contacts");
  const largeurCase = (W - 300) / liste.length;
  liste.forEach((c, i) => ligneContact(ctx, r, c, 300 + i * largeurCase, yb + 40, 26, largeurCase - 30));
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, H - 8, W, 8);
}

/* ---------- Story (1080 × 1920) ---------- */

function story(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffichePartenaire) {
  const { largeur: W, hauteur: H } = MODELES_AFFICHE_PARTENAIRE.story;
  fondFacettes(ctx, W, H, 2605);
  filigrane(ctx, r, e.code, W * 0.5, H * 0.56, 290);
  hexagone(ctx, W + 30, 660, 150, degradeOrange(ctx, 510, 810));
  hexagone(ctx, W - 150, 600, 26, "rgba(255,152,0,0.35)");
  hexagone(ctx, 30, 1330, 56, "rgba(255,152,0,0.2)");

  // En-tête
  dessinerImage(ctx, r.logoCjp, 44, 44, 160, 170);
  dessinerImage(ctx, r.universite, W - 300, 84, 256, 94);
  ctx.fillStyle = ENCRE;
  police(ctx, r, 800, 52);
  ctx.textAlign = "center";
  const nom = couperLignes(e.nom, (t) => ctx.measureText(t).width, 900, 2);
  nom.forEach((l, i) => ctx.fillText(l, W / 2, 312 + i * 62, 940));
  const y0 = 312 + (nom.length - 1) * 62;
  titreOrange(ctx, r, d.edition, W / 2, y0 + 120, 940, 100, 60);
  pastilleTheme(ctx, r, e.theme, W / 2, y0 + 150, 900, 24);

  // « Partenaire » et logo, ou le mot d'accueil
  if (d.mot !== undefined) grandMot(ctx, r, d.mot.trim() || "Bienvenue", W / 2, 1060, 940, 210, 90);
  else {
    titreOrange(ctx, r, d.titre || "Partenaire", W / 2, 760, 940, 120, 64);
    carteLogo(ctx, r, d, 90, 800, W - 180, 390);
  }

  // Dates : une pastille par jour, côte à côte
  police(ctx, r, 800, 40);
  const pastilles = d.jours.map((j) => ({ texte: j, l: 44 + 18 + ctx.measureText(j).width + 56 }));
  const ecart = 26;
  const total = pastilles.reduce((s, p) => s + p.l, 0) + ecart * (pastilles.length - 1);
  const echelle = Math.min(1, (W - 120) / total);
  let x = (W - total * echelle) / 2;
  for (const p of pastilles) {
    const l = p.l * echelle;
    ctx.fillStyle = BLANC;
    rectArrondi(ctx, x, 1240, l, 92, 46);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,152,0,0.45)";
    ctx.lineWidth = 3;
    ctx.stroke();
    pictoCalendrier(ctx, x + 28 * echelle, 1262, ORANGE);
    ctx.fillStyle = ENCRE;
    police(ctx, r, 800, 40 * echelle);
    ctx.textAlign = "left";
    ctx.fillText(p.texte, x + (28 + 44 + 18) * echelle, 1300);
    x += l + ecart * echelle;
  }

  // Lieu
  police(ctx, r, 800, 40);
  const lieu = d.lieu || "Lieu";
  const lLieu = Math.min(ctx.measureText(lieu).width, 860);
  const xl = (W - (lLieu + 62)) / 2;
  pictoLieu(ctx, xl, 1372, ORANGE, "#f4f4f4");
  ctx.fillStyle = ENCRE;
  ctx.textAlign = "left";
  ctx.fillText(lieu, xl + 62, 1414, 860);

  // Activités : grille 2 × 2
  const lc = 440;
  const hc = 88;
  d.activites.slice(0, 4).forEach((a, i) => {
    const cx = 80 + (i % 2) * (lc + 40);
    const cy = 1466 + Math.floor(i / 2) * (hc + 22);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    rectArrondi(ctx, cx, cy, lc, hc, 22);
    ctx.fill();
    ctx.fillStyle = ORANGE;
    rectArrondi(ctx, cx, cy, 10, hc, 5);
    ctx.fill();
    ctx.fillStyle = "#2a2a2a";
    centreQuiTient(ctx, r, a, cx + lc / 2 + 5, cy + hc / 2 + 12, lc - 50, 700, 34, 24);
  });

  // Contacts, l'un sous l'autre
  const liste = contacts(d, e);
  const hb = 64 + liste.length * 56;
  const yb = H - 66 - hb;
  ongletContacts(ctx, r, yb, hb, 300, W, liste[0].type === "site" ? "Infos" : "Contacts");
  liste.forEach((c, i) => ligneContact(ctx, r, c, 330, yb + hb / 2 + (i - (liste.length - 1) / 2) * 56, 32, W - 370));

  ctx.fillStyle = GRIS;
  centreQuiTient(ctx, r, e.site, W / 2, H - 24, 700, 600, 26, 18, 2);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(0, H - 8, W, 8);
}

/** Dessine l'affiche partenaire au format choisi, sur un canevas aux dimensions du modèle. */
export function dessinerAffichePartenaire(
  ctx: Ctx,
  r: RessourcesAffiche,
  e: EvenementAffiche,
  d: DonneesAffichePartenaire,
  modele: ModeleAffichePartenaire,
) {
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";
  if (modele === "publication") publication(ctx, r, e, d);
  else story(ctx, r, e, d);
  ctx.restore();
}
