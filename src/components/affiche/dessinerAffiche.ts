/**
 * Dessin de l'affiche « J'y serai ! » du FODR-5 (format story 1080 × 1920) sur un canevas,
 * dans le navigateur : la photo ne quitte jamais l'appareil de la personne.
 *
 * Charte FODR-5 (comme le modèle de certificat) : verts profonds, feuilles-circuits,
 * réseau de neurones discret, touches d'orange CJP, police Outfit.
 */
import {
  AFFICHE,
  CERCLE_PHOTO,
  couperLignes,
  grillePartenaires,
  placerPhoto,
  tailleQuiTient,
  type Recadrage,
} from "@/lib/affiche";

const W = AFFICHE.largeur;
const H = AFFICHE.hauteur;

const VERT_FONCE = "#0b3d2b";
const VERT_NUIT = "#06261b";
const VERT = "#2e7d32";
const VERT_CLAIR = "#66bb6a";
const TEAL = "#00897b";
const ORANGE = "#ff9800";
const BLANC = "#ffffff";

export type ImageAffiche = { image: CanvasImageSource; largeur: number; hauteur: number };

export type RessourcesAffiche = {
  /** Famille CSS de la police Outfit (chargée par next/font). */
  police: string;
  logoCjp: ImageAffiche;
  universite: ImageAffiche;
  partenaires: (ImageAffiche & { nom: string })[];
};

export type EvenementAffiche = {
  code: string;
  edition: string;
  nom: string;
  theme: string;
  jours: string;
  mois: string;
  lieu: string;
  site: string;
};

export type DonneesAffiche = {
  nom: string;
  profession: string;
  role: string;
  panel?: string;
  photo: (ImageAffiche & Recadrage) | null;
};

/* ---------- Chargement ---------- */

function chargerImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image introuvable : ${src}`));
    img.src = src;
  });
}

/** Police, logos du CJP et de l'université, logos des partenaires (ceux qui échouent sont ignorés). */
export async function chargerRessourcesAffiche(
  partenaires: { nom: string; logo: string; largeur: number; hauteur: number }[],
): Promise<RessourcesAffiche> {
  const variable = getComputedStyle(document.documentElement).getPropertyValue("--font-outfit").trim();
  const police = variable || "Outfit, system-ui, sans-serif";
  await Promise.all(
    ["400", "600", "800"].map((g) => document.fonts.load(`${g} 40px ${police}`, "J'Y SERAI ÉÈ – 0123").catch(() => [])),
  );
  const [logoCjp, universite, logos] = await Promise.all([
    chargerImage("/logo.png"),
    chargerImage("/images/universite-labe.png"),
    Promise.all(
      partenaires.map(async (p) => {
        try {
          const image = await chargerImage(p.logo);
          return { image, nom: p.nom, largeur: p.largeur || image.naturalWidth || 300, hauteur: p.hauteur || image.naturalHeight || 200 };
        } catch {
          return null;
        }
      }),
    ),
  ]);
  return {
    police,
    logoCjp: { image: logoCjp, largeur: logoCjp.naturalWidth, hauteur: logoCjp.naturalHeight },
    universite: { image: universite, largeur: universite.naturalWidth, hauteur: universite.naturalHeight },
    partenaires: logos.filter((l) => l !== null),
  };
}

/* ---------- Outils de dessin ---------- */

type Ctx = CanvasRenderingContext2D;

/** Générateur pseudo-aléatoire à graine : le décor est identique à chaque rendu. */
function hasard(graine: number) {
  let s = graine >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function police(ctx: Ctx, r: RessourcesAffiche, graisse: number, taille: number, espacement = 0) {
  ctx.font = `${graisse} ${taille}px ${r.police}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espacement}px`;
}

function rectArrondi(ctx: Ctx, x: number, y: number, l: number, h: number, rayon: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, l, h, rayon);
}

function contenir(img: ImageAffiche, x: number, y: number, l: number, h: number) {
  const e = Math.min(l / img.largeur, h / img.hauteur);
  const lw = img.largeur * e;
  const lh = img.hauteur * e;
  return { x: x + (l - lw) / 2, y: y + (h - lh) / 2, l: lw, h: lh };
}

function dessinerImage(ctx: Ctx, img: ImageAffiche, x: number, y: number, l: number, h: number) {
  const c = contenir(img, x, y, l, h);
  ctx.drawImage(img.image, c.x, c.y, c.l, c.h);
}

/** Feuille-circuit (boîte locale 114 × 200, pointe en bas), comme sur le certificat FODR-5. */
function feuilleCircuit(ctx: Ctx, x: number, y: number, echelle: number, angle: number, opacite = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.scale(echelle, echelle);
  ctx.translate(-57, -100);
  ctx.globalAlpha *= opacite;

  const feuille = new Path2D("M57 200 C 8 160 -6 70 57 0 C 120 70 106 160 57 200 Z");
  const degrade = ctx.createLinearGradient(0, 0, 114, 200);
  degrade.addColorStop(0, VERT_CLAIR);
  degrade.addColorStop(1, TEAL);
  ctx.fillStyle = degrade;
  ctx.fill(feuille);

  ctx.strokeStyle = VERT_FONCE;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const nervures: [number, number][][] = [
    [[57, 196], [57, 24]],
    [[57, 150], [32, 125], [32, 104]],
    [[57, 120], [84, 93], [84, 70]],
    [[57, 88], [36, 67], [36, 52]],
    [[57, 170], [82, 145]],
  ];
  for (const n of nervures) {
    ctx.beginPath();
    n.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
  ctx.fillStyle = VERT_FONCE;
  for (const [px, py] of [[32, 104], [84, 70], [36, 52], [82, 145], [57, 24]]) {
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Réseau de neurones discret (nœuds reliés), dans une zone. */
function reseau(ctx: Ctx, zone: { x: number; y: number; l: number; h: number }, n: number, graine: number, opacite: number) {
  const alea = hasard(graine);
  const noeuds = Array.from({ length: n }, () => ({ x: zone.x + alea() * zone.l, y: zone.y + alea() * zone.h }));
  ctx.save();
  ctx.strokeStyle = BLANC;
  ctx.fillStyle = BLANC;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < noeuds.length; i++) {
    for (let j = i + 1; j < noeuds.length; j++) {
      const d = Math.hypot(noeuds[i].x - noeuds[j].x, noeuds[i].y - noeuds[j].y);
      if (d < 190) {
        ctx.globalAlpha = opacite * (1 - d / 190);
        ctx.beginPath();
        ctx.moveTo(noeuds[i].x, noeuds[i].y);
        ctx.lineTo(noeuds[j].x, noeuds[j].y);
        ctx.stroke();
      }
    }
  }
  for (const p of noeuds) {
    ctx.globalAlpha = opacite * 2.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Piste de circuit : segments à angles droits terminés par une pastille. */
function piste(ctx: Ctx, points: [number, number][], couleur: string, opacite: number) {
  ctx.save();
  ctx.globalAlpha = opacite;
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  const [fx, fy] = points[points.length - 1];
  ctx.beginPath();
  ctx.arc(fx, fy, 7, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function texteCentre(ctx: Ctx, texte: string, y: number) {
  ctx.textAlign = "center";
  ctx.fillText(texte, W / 2, y);
}

/* ---------- Affiche ---------- */

function fond(ctx: Ctx) {
  const degrade = ctx.createLinearGradient(0, 0, 0, H);
  degrade.addColorStop(0, "#0f5138");
  degrade.addColorStop(0.45, VERT_FONCE);
  degrade.addColorStop(1, VERT_NUIT);
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, W, H);

  // Halos : orange en haut à droite, teal derrière la photo
  const halo = (x: number, y: number, r: number, couleur: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, couleur);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  halo(980, 220, 520, "rgba(255,152,0,0.16)");
  halo(CERCLE_PHOTO.cx, CERCLE_PHOTO.cy, 560, "rgba(0,137,123,0.32)");
  halo(80, 1500, 480, "rgba(102,187,106,0.12)");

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

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, Math.PI * 2);
  ctx.clip();
  if (d.photo) {
    const p = placerPhoto(d.photo, d.photo, rayon * 2);
    ctx.drawImage(d.photo.image, cx - p.l / 2 + p.dx, cy - p.h / 2 + p.dy, p.l, p.h);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(cx - rayon, cy - rayon, rayon * 2, rayon * 2);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(cx, cy - 60, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 210, 190, 150, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    police(ctx, r, 600, 30);
    texteCentre(ctx, "Ta photo ici", cy + 100);
  }
  ctx.restore();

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

function pictoCalendrier(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.fillStyle = ORANGE;
  ctx.lineWidth = 4;
  rectArrondi(ctx, x, y + 6, 44, 40, 8);
  ctx.stroke();
  ctx.fillRect(x, y + 6, 44, 12);
  ctx.fillRect(x + 10, y, 4, 12);
  ctx.fillRect(x + 30, y, 4, 12);
  ctx.restore();
}

function pictoLieu(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(x + 22, y + 18, 18, Math.PI, 0);
  ctx.lineTo(x + 22, y + 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = VERT_FONCE;
  ctx.beginPath();
  ctx.arc(x + 22, y + 18, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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

const TITRE_PARTENAIRES = 36;
const MARGE_CARTE = 18;

/** Hauteur de la carte des partenaires : juste ce qu'il faut, sans dépasser `hauteurMax`. */
function hauteurCartePartenaires(n: number, hauteurMax: number): number {
  hauteurMax = Math.max(hauteurMax, 90);
  const cases = grillePartenaires(n, { x: 0, y: 0, l: 960 - 48, h: hauteurMax - MARGE_CARTE * 2 }, 12);
  const haut = Math.min(...cases.map((c) => c.y));
  const bas = Math.max(...cases.map((c) => c.y + c.h));
  return Math.min(hauteurMax, bas - haut + MARGE_CARTE * 2);
}

function partenaires(ctx: Ctx, r: RessourcesAffiche, y: number, hauteurCarte: number) {
  ctx.fillStyle = ORANGE;
  police(ctx, r, 600, 24, 8);
  texteCentre(ctx, "NOS PARTENAIRES", y + 20);
  const carte = { x: 60, y: y + TITRE_PARTENAIRES, l: 960, h: hauteurCarte };
  ctx.fillStyle = BLANC;
  rectArrondi(ctx, carte.x, carte.y, carte.l, carte.h, 24);
  ctx.fill();
  const zone = { x: carte.x + 24, y: carte.y + MARGE_CARTE, l: carte.l - 48, h: carte.h - MARGE_CARTE * 2 };
  const cases = grillePartenaires(r.partenaires.length, zone, 12);
  r.partenaires.forEach((p, i) => {
    const c = cases[i];
    const marge = c.l * 0.08;
    dessinerImage(ctx, p, c.x + marge, c.y + marge, c.l - marge * 2, c.h - marge * 2);
  });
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

/** Dessine l'affiche complète sur un canevas de 1080 × 1920. */
export function dessinerAffiche(ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffiche) {
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";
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
  const carte = n > 0 ? hauteurCartePartenaires(n, libre - HAUTEUR_INFOS - ecart - TITRE_PARTENAIRES) : 0;
  const bloc = HAUTEUR_INFOS + (n > 0 ? ecart + TITRE_PARTENAIRES + carte : 0);
  const yInfos = finIdentite + ecart + Math.max(0, (libre - bloc) / 2);
  infos(ctx, r, e, yInfos);
  if (n > 0) partenaires(ctx, r, yInfos + HAUTEUR_INFOS + ecart, carte);
  pied(ctx, r, e);
  ctx.restore();
}
