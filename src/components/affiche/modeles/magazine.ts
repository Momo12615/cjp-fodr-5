/**
 * Modèle « Magazine » : fond clair, photo pleine largeur coupée par une vague verte,
 * grand titre vert foncé aligné à gauche, carte de l'événement vert profond.
 */
import { couperLignes, estCompact, tailleQuiTient, zonePhoto, type ZonePhoto } from "@/lib/affiche";

import {
  BLANC,
  blocPartenaires,
  dessinerImage,
  dessinerPhoto,
  feuilleCircuit,
  H,
  hauteurCartePartenaires,
  ORANGE,
  pictoCalendrier,
  pictoLieu,
  police,
  rectArrondi,
  reseau,
  texteCentre,
  TITRE_PARTENAIRES,
  VERT,
  VERT_CLAIR,
  VERT_FONCE,
  W,
  type Ctx,
  type DonneesAffiche,
  type EvenementAffiche,
  type RessourcesAffiche,
} from "../outils";

const CREME = "#f6f3ec";
const ENCRE = "#151515";
const MARGE = 70;

/**
 * Bas de la photo (`bas` : hauteur de la zone photo) : vague descendant de droite à gauche
 * (`suite` : prolonge le tracé en cours).
 */
function vague(ctx: Ctx, bas: number, decalage = 0, suite = false) {
  if (suite) ctx.lineTo(W, bas - 110 + decalage);
  else ctx.moveTo(W, bas - 110 + decalage);
  ctx.bezierCurveTo(760, bas + 10 + decalage, 330, bas - 140 + decalage, 0, bas - 25 + decalage);
}

function fond(ctx: Ctx, bas: number) {
  ctx.fillStyle = CREME;
  ctx.fillRect(0, 0, W, H);
  reseau(ctx, { x: 0, y: bas, l: W, h: H - bas - 20 }, 26, 11, 0.12, VERT);
}

function photo(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, ZONE: ZonePhoto) {
  const bas = ZONE.h;
  dessinerPhoto(
    ctx,
    r,
    d,
    ZONE,
    () => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      vague(ctx, bas, 0, true);
      ctx.closePath();
    },
    { fond: "#dfe7e1", silhouette: "#b9c9bd", texte: "#55705e" },
  );

  // Dégradé sombre en haut : les logos restent lisibles sur toutes les photos
  const g = ctx.createLinearGradient(0, 0, 0, 280);
  g.addColorStop(0, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 280);

  // Vagues verte et orange sous la photo
  ctx.lineCap = "round";
  ctx.strokeStyle = VERT;
  ctx.lineWidth = 18;
  ctx.beginPath();
  vague(ctx, bas, 4);
  ctx.stroke();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  vague(ctx, bas, 26);
  ctx.stroke();
}

function entete(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = BLANC;
  rectArrondi(ctx, 48, 48, 520, 116, 26);
  ctx.fill();
  ctx.restore();
  dessinerImage(ctx, r.logoCjp, 66, 58, 92, 96);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(172, 70, 2, 72);
  dessinerImage(ctx, r.universite, 188, 64, 360, 84);

  // Code de l'édition, en haut à droite
  police(ctx, r, 800, 38, 1);
  const l = ctx.measureText(e.code).width + 48;
  ctx.fillStyle = ORANGE;
  rectArrondi(ctx, W - 48 - l, 74, l, 64, 32);
  ctx.fill();
  ctx.fillStyle = ENCRE;
  texteCentre(ctx, e.code, 119, W - 48 - l / 2);
}

function theme(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, bas: number) {
  police(ctx, r, 800, 26, 2);
  const t = e.theme.toUpperCase();
  const l = Math.min(ctx.measureText(t).width + 100, 900);
  const y = bas - 200;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = VERT;
  rectArrondi(ctx, MARGE - 10, y, l, 60, 30);
  ctx.fill();
  ctx.restore();
  feuilleCircuit(ctx, MARGE + 28, y + 30, 0.22, 35, 1, "#0b3d2b");
  ctx.fillStyle = BLANC;
  ctx.textAlign = "left";
  ctx.fillText(t, MARGE + 62, y + 40, l - 90);
}

function jySerai(ctx: Ctx, r: RessourcesAffiche, bas: number, compact: boolean): number {
  const y = bas + (compact ? 102 : 118);
  police(ctx, r, 800, compact ? 92 : 112, -1);
  ctx.textAlign = "left";
  ctx.fillStyle = VERT_FONCE;
  ctx.fillText("J'Y SERAI", MARGE, y);
  const l = ctx.measureText("J'Y SERAI ").width;
  ctx.fillStyle = ORANGE;
  ctx.fillText("!", MARGE + l, y);
  feuilleCircuit(ctx, 960, bas + 64, compact ? 0.5 : 0.62, 28, 0.95);
  feuilleCircuit(ctx, 1030, bas + 130, compact ? 0.28 : 0.34, 70, 0.8);
  return y;
}

function identite(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, y0: number): number {
  const largeur = W - MARGE * 2;
  const nom = d.nom.trim() || "Ton nom";
  ctx.textAlign = "left";
  ctx.fillStyle = d.nom.trim() ? ENCRE : "rgba(0,0,0,0.3)";
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t), ctx.measureText(nom).width), largeur, 62, 40);
  police(ctx, r, 800, taille);
  const [ligne] = couperLignes(nom, (t) => ctx.measureText(t).width, largeur, 1);
  ctx.fillText(ligne, MARGE, y0 + taille * 0.8);
  let y = y0 + taille * 0.8 + 12;

  const profession = d.profession.trim();
  police(ctx, r, 400, 32);
  ctx.fillStyle = "#4a4a4a";
  for (const l of profession ? couperLignes(profession, (t) => ctx.measureText(t).width, largeur, 2) : []) {
    y += 40;
    ctx.fillText(l, MARGE, y);
  }
  y += profession ? 26 : 16;

  police(ctx, r, 800, 24, 4);
  const role = d.role.toUpperCase();
  const l = ctx.measureText(role).width + 56;
  ctx.fillStyle = VERT;
  rectArrondi(ctx, MARGE, y, l, 50, 25);
  ctx.fill();
  ctx.fillStyle = BLANC;
  texteCentre(ctx, role, y + 34, MARGE + l / 2);
  y += 50;

  if (d.panel) {
    police(ctx, r, 400, 24);
    ctx.fillStyle = "#5b5b5b";
    ctx.textAlign = "left";
    y += 6;
    for (const ligne of couperLignes(`Panel : « ${d.panel} »`, (t) => ctx.measureText(t).width, largeur, 2)) {
      y += 30;
      ctx.fillText(ligne, MARGE, y);
    }
  }
  return y;
}

const HAUTEUR_CARTE = 186;

function carteEvenement(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, y: number) {
  const x = 60;
  const l = W - 120;
  const g = ctx.createLinearGradient(x, y, x + l, y + HAUTEUR_CARTE);
  g.addColorStop(0, VERT_FONCE);
  g.addColorStop(1, "#0e5a3e");
  ctx.fillStyle = g;
  rectArrondi(ctx, x, y, l, HAUTEUR_CARTE, 28);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = ORANGE;
  police(ctx, r, 600, 22, 6);
  ctx.fillText(`${e.edition.toUpperCase()} · ${e.code}`, x + 36, y + 46);
  ctx.fillStyle = BLANC;
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t), ctx.measureText(e.nom).width), l - 72, 34, 24);
  police(ctx, r, 800, taille);
  ctx.fillText(e.nom, x + 36, y + 90, l - 72);

  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(x + 36, y + 110, l - 72, 2);

  pictoCalendrier(ctx, x + 36, y + 124, ORANGE);
  ctx.fillStyle = BLANC;
  police(ctx, r, 600, 24);
  ctx.textAlign = "left";
  ctx.fillText(`${e.jours} ${e.mois}`, x + 96, y + 160, 380);
  pictoLieu(ctx, x + 500, y + 120, VERT_CLAIR, VERT_FONCE);
  ctx.fillStyle = BLANC;
  ctx.fillText(e.lieu, x + 560, y + 160, l - 596);
}

function pied(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  ctx.fillStyle = ORANGE;
  ctx.fillRect(W / 2 - 40, H - 74, 80, 4);
  ctx.fillStyle = VERT_FONCE;
  police(ctx, r, 600, 24, 3);
  texteCentre(ctx, e.site, H - 34);
}

export function dessinerMagazine(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffiche) {
  const n = r.partenaires.length;
  const compact = estCompact(n);
  const zone = zonePhoto("magazine", n);
  fond(ctx, zone.h);
  photo(ctx, r, d, zone);
  entete(ctx, r, e);
  theme(ctx, r, e, zone.h);
  const finTitre = jySerai(ctx, r, zone.h, compact);
  const finIdentite = identite(ctx, r, d, finTitre + (compact ? 20 : 28));

  const basContenu = H - 96;
  const ecart = 24;
  const libre = basContenu - (finIdentite + ecart);
  const carte = hauteurCartePartenaires(n, W - 120, libre - HAUTEUR_CARTE - ecart - TITRE_PARTENAIRES);
  const bloc = HAUTEUR_CARTE + (n > 0 ? ecart + TITRE_PARTENAIRES + carte : 0);
  const yCarte = finIdentite + ecart + Math.max(0, (libre - bloc) / 2);
  carteEvenement(ctx, r, e, yCarte);
  if (n > 0) {
    blocPartenaires(ctx, r, {
      x: 60,
      y: yCarte + HAUTEUR_CARTE + ecart,
      l: W - 120,
      hauteurCarte: carte,
      titre: VERT_FONCE,
      bordure: "#e3ddd0",
      aligne: "left",
    });
  }
  pied(ctx, r, e);
}
