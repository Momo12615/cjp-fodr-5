/**
 * Modèle « FODR-5 Nature » : verts profonds, feuilles-circuits, réseau de neurones discret,
 * photo ronde et bandeau orange « J'Y SERAI ! ».
 */
import { couperLignes, tailleQuiTient, ZONES_PHOTO } from "@/lib/affiche";

import {
  BLANC,
  blocPartenaires,
  dessinerImage,
  dessinerPhoto,
  feuilleCircuit,
  H,
  halo,
  hauteurCartePartenaires,
  ORANGE,
  pictoCalendrier,
  pictoLieu,
  piste,
  police,
  rectArrondi,
  reseau,
  TEAL,
  texteCentre,
  TITRE_PARTENAIRES,
  VERT,
  VERT_CLAIR,
  VERT_FONCE,
  VERT_NUIT,
  W,
  type Ctx,
  type DonneesAffiche,
  type EvenementAffiche,
  type RessourcesAffiche,
} from "../outils";

const ZONE = ZONES_PHOTO.fodr5;
const CERCLE_PHOTO = { cx: ZONE.x + ZONE.l / 2, cy: ZONE.y + ZONE.h / 2, r: ZONE.l / 2 };

/* ---------- Affiche ---------- */

function fond(ctx: Ctx) {
  const degrade = ctx.createLinearGradient(0, 0, 0, H);
  degrade.addColorStop(0, "#0f5138");
  degrade.addColorStop(0.45, VERT_FONCE);
  degrade.addColorStop(1, VERT_NUIT);
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, W, H);

  // Halos : orange en haut à droite, teal derrière la photo
  halo(ctx, 980, 220, 520, "rgba(255,152,0,0.16)");
  halo(ctx, CERCLE_PHOTO.cx, CERCLE_PHOTO.cy, 560, "rgba(0,137,123,0.32)");
  halo(ctx, 80, 1500, 480, "rgba(102,187,106,0.12)");

  reseau(ctx, { x: 0, y: 200, l: W, h: 420 }, 34, 5, 0.07);
  reseau(ctx, { x: 0, y: 1180, l: W, h: 360 }, 22, 27, 0.05);

  piste(ctx, [[0, 690], [70, 690], [110, 650], [110, 560]], VERT_CLAIR, 0.35);
  piste(ctx, [[0, 760], [140, 760], [170, 790]], VERT_CLAIR, 0.25);
  piste(ctx, [[W, 1010], [990, 1010], [950, 1050], [950, 1120]], ORANGE, 0.45);
  piste(ctx, [[W, 940], [1010, 940]], VERT_CLAIR, 0.3);
}

function entete(ctx: Ctx, r: RessourcesAffiche) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = BLANC;
  rectArrondi(ctx, 60, 56, 960, 136, 32);
  ctx.fill();
  ctx.restore();

  dessinerImage(ctx, r.logoCjp, 84, 68, 100, 112);
  ctx.fillStyle = "#111111";
  ctx.textAlign = "left";
  police(ctx, r, 800, 30);
  ctx.fillText("Club des Jeunes", 198, 116);
  ctx.fillText("Programmeurs", 198, 150);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(560, 82, 2, 84);
  dessinerImage(ctx, r.universite, 584, 72, 412, 104);
}

function titre(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  ctx.fillStyle = ORANGE;
  police(ctx, r, 600, 28, 9);
  texteCentre(ctx, `${e.edition.toUpperCase()} · ${e.code}`, 268);

  ctx.fillStyle = BLANC;
  const mots = e.nom.toUpperCase();
  const lignes = couperLignes(mots, (t) => (police(ctx, r, 800, 58), ctx.measureText(t).width), 900, 2);
  police(ctx, r, 800, 58);
  lignes.forEach((l, i) => texteCentre(ctx, l, 340 + i * 64));

  // Pastille du thème, avec une feuille
  const y = 340 + lignes.length * 64 - 10;
  police(ctx, r, 800, 30, 2);
  const theme = e.theme.toUpperCase();
  const largeur = Math.min(ctx.measureText(theme).width + 130, 960);
  const x = (W - largeur) / 2;
  const degrade = ctx.createLinearGradient(x, 0, x + largeur, 0);
  degrade.addColorStop(0, VERT);
  degrade.addColorStop(1, TEAL);
  ctx.fillStyle = degrade;
  rectArrondi(ctx, x, y, largeur, 66, 33);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();
  feuilleCircuit(ctx, x + 44, y + 33, 0.24, 35);
  ctx.fillStyle = BLANC;
  ctx.textAlign = "left";
  ctx.fillText(theme, x + 84, y + 44, largeur - 110);
}

function photo(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche) {
  const { cx, cy, r: rayon } = CERCLE_PHOTO;

  // Anneaux : fin halo blanc, arc orange et arc vert
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon + 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.strokeStyle = VERT_CLAIR;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon + 18, Math.PI * 0.15, Math.PI * 1.05);
  ctx.stroke();
  ctx.strokeStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon + 18, Math.PI * 1.15, Math.PI * 2.05);
  ctx.stroke();
  ctx.fillStyle = BLANC;
  for (const a of [Math.PI * 1.1, Math.PI * 0.1]) {
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (rayon + 18), cy + Math.sin(a) * (rayon + 18), 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  dessinerPhoto(
    ctx,
    r,
    d,
    ZONE,
    () => {
      ctx.beginPath();
      ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
    },
    { fond: "rgba(255,255,255,0.07)", silhouette: "rgba(255,255,255,0.22)", texte: "rgba(255,255,255,0.6)" },
  );

  feuilleCircuit(ctx, cx + rayon + 10, cy - rayon + 40, 0.9, 32);
  feuilleCircuit(ctx, cx + rayon + 70, cy - rayon + 150, 0.45, 70, 0.85);
  feuilleCircuit(ctx, cx - rayon - 20, cy + rayon - 90, 0.55, -40, 0.9);
}

function jySerai(ctx: Ctx, r: RessourcesAffiche) {
  const y = CERCLE_PHOTO.cy + CERCLE_PHOTO.r + 30;
  ctx.save();
  ctx.translate(W / 2, y);
  ctx.rotate((-4 * Math.PI) / 180);
  police(ctx, r, 800, 92, 1);
  const texte = "J'Y SERAI !";
  const l = ctx.measureText(texte).width + 100;
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = ORANGE;
  rectArrondi(ctx, -l / 2, -64, l, 128, 22);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#111111";
  ctx.textAlign = "center";
  ctx.fillText(texte, 0, 33);
  ctx.restore();
}

/** Nom, profession, rôle (et panel) ; renvoie l'ordonnée du bas du bloc. */
function identite(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, y0: number): number {
  const nom = d.nom.trim();
  ctx.fillStyle = nom ? BLANC : "rgba(255,255,255,0.35)";
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t), ctx.measureText(nom || "Ton nom").width), 940, 68, 42);
  police(ctx, r, 800, taille);
  const [ligneNom] = couperLignes(nom || "Ton nom", (t) => ctx.measureText(t).width, 940, 1);
  texteCentre(ctx, ligneNom, y0 + taille * 0.8);
  let y = y0 + taille * 0.8 + 16;

  // Profession facultative : pas de texte de remplacement, il finirait sur l'image téléchargée
  const profession = d.profession.trim();
  police(ctx, r, 400, 34);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  for (const l of profession ? couperLignes(profession, (t) => ctx.measureText(t).width, 900, 2) : []) {
    y += 42;
    texteCentre(ctx, l, y);
  }
  y += profession ? 34 : 22;

  // Rôle : pastille orange
  police(ctx, r, 800, 26, 5);
  const role = d.role.toUpperCase();
  const l = ctx.measureText(role).width + 64;
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3;
  rectArrondi(ctx, (W - l) / 2, y, l, 56, 28);
  ctx.stroke();
  ctx.fillStyle = ORANGE;
  texteCentre(ctx, role, y + 38);
  y += 56;

  if (d.panel) {
    police(ctx, r, 400, 24);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    y += 8;
    for (const ligne of couperLignes(`Panel : « ${d.panel} »`, (t) => ctx.measureText(t).width, 920, 2)) {
      y += 30;
      texteCentre(ctx, ligne, y);
    }
  }
  return y;
}

const HAUTEUR_INFOS = 92;

function infos(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, y: number) {
  const cartes = [
    { x: 60, haut: e.jours, bas: e.mois.toUpperCase(), picto: pictoCalendrier },
    { x: 550, haut: e.lieu, bas: "LABÉ · GUINÉE", picto: pictoLieu },
  ];
  for (const c of cartes) {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    rectArrondi(ctx, c.x, y, 470, HAUTEUR_INFOS, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();
    c.picto(ctx, c.x + 28, y + 20);
    ctx.textAlign = "left";
    ctx.fillStyle = BLANC;
    police(ctx, r, 600, 28);
    ctx.fillText(c.haut, c.x + 96, y + 42, 350);
    ctx.fillStyle = VERT_CLAIR;
    police(ctx, r, 800, 22, 3);
    ctx.fillText(c.bas, c.x + 96, y + 74, 350);
  }
}

function pied(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  // Vagues
  const vague = (y: number, amplitude: number, couleur: string) => {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, y);
    ctx.bezierCurveTo(W * 0.3, y - amplitude, W * 0.6, y + amplitude, W, y - amplitude / 2);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  };
  vague(1838, 26, "rgba(0,137,123,0.55)");
  vague(1852, 20, VERT_NUIT);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 1852);
  ctx.bezierCurveTo(W * 0.3, 1832, W * 0.6, 1872, W, 1842);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  police(ctx, r, 600, 26, 2);
  texteCentre(ctx, e.site, 1898);
}

export function dessinerFodr5(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffiche) {
  fond(ctx);
  entete(ctx, r);
  titre(ctx, r, e);
  photo(ctx, r, d);
  jySerai(ctx, r);

  const finIdentite = identite(ctx, r, d, CERCLE_PHOTO.cy + CERCLE_PHOTO.r + 128);
  const basContenu = 1812;
  const ecart = 22;
  // Bloc du bas (dates et lieu, partenaires), centré dans l'espace libre sous l'identité
  const libre = basContenu - (finIdentite + ecart);
  const n = r.partenaires.length;
  const carte = hauteurCartePartenaires(n, 960, libre - HAUTEUR_INFOS - ecart - TITRE_PARTENAIRES);
  const bloc = HAUTEUR_INFOS + (n > 0 ? ecart + TITRE_PARTENAIRES + carte : 0);
  const yInfos = finIdentite + ecart + Math.max(0, (libre - bloc) / 2);
  infos(ctx, r, e, yInfos);
  if (n > 0) blocPartenaires(ctx, r, { x: 60, y: yInfos + HAUTEUR_INFOS + ecart, l: 960, hauteurCarte: carte, titre: ORANGE });
  pied(ctx, r, e);
}
