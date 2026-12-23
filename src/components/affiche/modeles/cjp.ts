/**
 * Modèle « Charte CJP » : noir, orange et blanc comme le certificat « Charte CJP » ;
 * coins orange, pistes de circuit, grand titre FODR-5, photo carrée aux coins coupés.
 */
import { couperLignes, estCompact, tailleQuiTient, zonePhoto, type ZonePhoto } from "@/lib/affiche";

import {
  BLANC,
  blocPartenaires,
  dessinerImage,
  dessinerPhoto,
  H,
  halo,
  hauteurCartePartenaires,
  NOIR,
  ORANGE,
  panelsEtContacts,
  pictoCalendrier,
  pictoLieu,
  piste,
  police,
  rectArrondi,
  texteCentre,
  TITRE_PARTENAIRES,
  W,
  type Ctx,
  type DonneesAffiche,
  type EvenementAffiche,
  type RessourcesAffiche,
} from "../outils";

const COIN = 70;

/** Rectangle aux coins haut-gauche et bas-droit coupés. */
function chanfrein(ctx: Ctx, x: number, y: number, l: number, h: number, c: number) {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + l, y);
  ctx.lineTo(x + l, y + h - c);
  ctx.lineTo(x + l - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function fond(ctx: Ctx) {
  ctx.fillStyle = NOIR;
  ctx.fillRect(0, 0, W, H);
  halo(ctx, 920, 300, 620, "rgba(255,152,0,0.15)");
  halo(ctx, 120, 1450, 520, "rgba(255,152,0,0.07)");

  // Trame de points
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);

  // Pistes de circuit
  piste(ctx, [[36, 600], [110, 600], [150, 640], [150, 760]], ORANGE, 0.5);
  piste(ctx, [[36, 820], [90, 820], [120, 850], [120, 960]], ORANGE, 0.3);
  piste(ctx, [[W - 36, 700], [W - 110, 700], [W - 150, 740], [W - 150, 900]], ORANGE, 0.45);
  piste(ctx, [[W - 36, 980], [W - 120, 980]], BLANC, 0.18);
  piste(ctx, [[36, 1080], [140, 1080], [180, 1040]], BLANC, 0.15);

  // Cadre fin et coins épais
  ctx.strokeStyle = "rgba(255,152,0,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 8;
  ctx.lineCap = "square";
  const coins: [number, number, number, number][] = [
    [36, 36, 1, 1],
    [W - 36, 36, -1, 1],
    [36, H - 36, 1, -1],
    [W - 36, H - 36, -1, -1],
  ];
  for (const [x, y, sx, sy] of coins) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * 80);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * 80, y);
    ctx.stroke();
  }
}

function entete(ctx: Ctx, r: RessourcesAffiche) {
  ctx.fillStyle = BLANC;
  ctx.beginPath();
  ctx.arc(140, 134, 62, 0, Math.PI * 2);
  ctx.fill();
  dessinerImage(ctx, r.logoCjp, 92, 82, 96, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = BLANC;
  police(ctx, r, 800, 28, 2);
  ctx.fillText("CLUB DES JEUNES", 222, 126);
  ctx.fillStyle = ORANGE;
  ctx.fillText("PROGRAMMEURS", 222, 162);

  ctx.fillStyle = BLANC;
  rectArrondi(ctx, 640, 84, 364, 100, 18);
  ctx.fill();
  dessinerImage(ctx, r.universite, 660, 92, 324, 84);
}

function titre(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, compact: boolean) {
  // Mise en page compacte : grand titre réduit, tout remonte de 36 px
  const dy = compact ? -36 : 0;
  ctx.fillStyle = ORANGE;
  police(ctx, r, 600, compact ? 24 : 26, 10);
  texteCentre(ctx, e.edition.toUpperCase(), 258 - (compact ? 8 : 0));

  // « FODR-5 » en très grand : lettres blanches, numéro orange
  const tiret = e.code.lastIndexOf("-");
  const debut = tiret > 0 ? e.code.slice(0, tiret) : e.code;
  const fin = tiret > 0 ? e.code.slice(tiret) : "";
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t, -2), ctx.measureText(e.code).width), 900, compact ? 124 : 160, 90);
  police(ctx, r, 800, taille, -2);
  const l1 = ctx.measureText(debut).width;
  const l2 = ctx.measureText(fin).width;
  const x = (W - l1 - l2) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = BLANC;
  ctx.fillText(debut, x, 388 + dy);
  ctx.fillStyle = ORANGE;
  ctx.fillText(fin, x + l1, 388 + dy);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  police(ctx, r, 600, 25, 4);
  const [nom] = couperLignes(e.nom.toUpperCase(), (t) => ctx.measureText(t).width, 960, 1);
  texteCentre(ctx, nom, 436 + dy);

  // Thème : bandeau orange, texte noir
  police(ctx, r, 800, 24, 3);
  const theme = e.theme.toUpperCase();
  const l = Math.min(ctx.measureText(theme).width + 56, 960);
  ctx.fillStyle = ORANGE;
  chanfrein(ctx, (W - l) / 2, 456 + dy, l, 46, 14);
  ctx.fill();
  ctx.fillStyle = NOIR;
  texteCentre(ctx, theme, 488 + dy);
}

function photo(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, ZONE: ZonePhoto) {
  // Contour orange décalé, derrière la photo
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 6;
  chanfrein(ctx, ZONE.x + 26, ZONE.y + 26, ZONE.l, ZONE.h, COIN);
  ctx.stroke();

  dessinerPhoto(ctx, r, d, ZONE, () => chanfrein(ctx, ZONE.x, ZONE.y, ZONE.l, ZONE.h, COIN), {
    fond: "#1c1c1c",
    silhouette: "rgba(255,255,255,0.16)",
    texte: "rgba(255,255,255,0.55)",
  });

  ctx.strokeStyle = BLANC;
  ctx.lineWidth = 3;
  chanfrein(ctx, ZONE.x, ZONE.y, ZONE.l, ZONE.h, COIN);
  ctx.stroke();
  // Petits repères de circuit aux coins coupés
  ctx.fillStyle = ORANGE;
  for (const [x, y] of [
    [ZONE.x + COIN / 2, ZONE.y + COIN / 2],
    [ZONE.x + ZONE.l - COIN / 2, ZONE.y + ZONE.h - COIN / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(x - 12, y - 12, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function jySerai(ctx: Ctx, r: RessourcesAffiche, ZONE: ZonePhoto, compact: boolean, bandeau = "J'Y SERAI !"): number {
  const y = ZONE.y + ZONE.h + (compact ? 122 : 142);
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t, -1), ctx.measureText(bandeau).width), 940, compact ? 96 : 116, 60);
  police(ctx, r, 800, taille, -1);
  ctx.fillStyle = ORANGE;
  texteCentre(ctx, bandeau, y);
  // Soulignement façon piste
  const l = ctx.measureText(bandeau).width;
  ctx.strokeStyle = BLANC;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo((W - l) / 2 + 20, y + 26);
  ctx.lineTo(W / 2 + l / 2 - 90, y + 26);
  ctx.lineTo(W / 2 + l / 2 - 60, y + 4);
  ctx.stroke();
  ctx.fillStyle = BLANC;
  ctx.beginPath();
  ctx.arc((W - l) / 2 + 20, y + 26, 7, 0, Math.PI * 2);
  ctx.fill();
  return y + 34;
}

function identite(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, y0: number): number {
  const nom = d.nom.trim() || "Ton nom";
  ctx.fillStyle = d.nom.trim() ? BLANC : "rgba(255,255,255,0.35)";
  const taille = tailleQuiTient((t) => (police(ctx, r, 800, t), ctx.measureText(nom).width), 940, 64, 40);
  police(ctx, r, 800, taille);
  const [ligne] = couperLignes(nom, (t) => ctx.measureText(t).width, 940, 1);
  texteCentre(ctx, ligne, y0 + taille * 0.8);
  let y = y0 + taille * 0.8 + 14;

  const profession = d.profession.trim();
  police(ctx, r, 400, 32);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  for (const l of profession ? couperLignes(profession, (t) => ctx.measureText(t).width, 900, 2) : []) {
    y += 40;
    texteCentre(ctx, l, y);
  }
  y += profession ? 30 : 18;

  // Rôle : pastille orange (aucune si le rôle est vide, ex. affiche d'un partenaire)
  if (d.role.trim()) {
    police(ctx, r, 800, 26, 5);
    const role = d.role.toUpperCase();
    const l = ctx.measureText(role).width + 64;
    ctx.fillStyle = ORANGE;
    chanfrein(ctx, (W - l) / 2, y, l, 54, 14);
    ctx.fill();
    ctx.fillStyle = NOIR;
    texteCentre(ctx, role, y + 37);
    y += 54;
  }

  if (d.panel) {
    police(ctx, r, 400, 24);
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    y += 8;
    for (const ligne of couperLignes(`${d.libellePanel ?? "Panel"} : « ${d.panel} »`, (t) => ctx.measureText(t).width, 920, 2)) {
      y += 30;
      texteCentre(ctx, ligne, y);
    }
  }
  return y;
}

const HAUTEUR_INFOS = 64;

/** Dates et lieu sur une seule ligne. */
function infos(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, y: number) {
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(60, y, 960, HAUTEUR_INFOS);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(60, y, 6, HAUTEUR_INFOS);
  ctx.fillRect(588, y + 14, 3, HAUTEUR_INFOS - 28);
  pictoCalendrier(ctx, 90, y + 8, ORANGE);
  pictoLieu(ctx, 616, y + 6, ORANGE, NOIR);
  ctx.textAlign = "left";
  ctx.fillStyle = BLANC;
  police(ctx, r, 600, 26);
  ctx.fillText(`${e.jours} ${e.mois}`, 152, y + 42, 420);
  ctx.fillText(e.lieu, 678, y + 42, 320);
}

function pied(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche) {
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.moveTo(36, H - 36);
  ctx.lineTo(36, H - 96);
  ctx.lineTo(W - 96, H - 96);
  ctx.lineTo(W - 36, H - 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = NOIR;
  police(ctx, r, 800, 26, 3);
  texteCentre(ctx, e.site, H - 54);
}

export function dessinerCjp(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffiche) {
  const n = r.partenaires.length;
  const compact = estCompact(n);
  const zone = zonePhoto("cjp", n);
  fond(ctx);
  entete(ctx, r);
  titre(ctx, r, e, compact);
  photo(ctx, r, d, zone);
  const finTitre = jySerai(ctx, r, zone, compact, d.bandeau);
  const ecart = 22;
  let finIdentite = identite(ctx, r, d, finTitre + 18);
  // Panels et contacts (affiches des partenaires) : sous l'identité
  const couleurs = { carte: "rgba(255,255,255,0.05)", bordure: "rgba(255,152,0,0.35)", titre: ORANGE, texte: BLANC, numero: ORANGE, chiffre: NOIR };
  if (panelsEtContacts(ctx, r, d, finIdentite + ecart + 6, couleurs, false)) {
    finIdentite = finIdentite + ecart + 6 + panelsEtContacts(ctx, r, d, finIdentite + ecart + 6, couleurs, true);
  }

  const basContenu = H - 112;
  const libre = basContenu - (finIdentite + ecart);
  const carte = hauteurCartePartenaires(n, 960, libre - HAUTEUR_INFOS - ecart - TITRE_PARTENAIRES);
  const bloc = HAUTEUR_INFOS + (n > 0 ? ecart + TITRE_PARTENAIRES + carte : 0);
  const yInfos = finIdentite + ecart + Math.max(0, (libre - bloc) / 2);
  infos(ctx, r, e, yInfos);
  if (n > 0) blocPartenaires(ctx, r, { x: 60, y: yInfos + HAUTEUR_INFOS + ecart, l: 960, hauteurCarte: carte, titre: ORANGE, rayon: 6 });
  pied(ctx, r, e);
}
