/**
 * Outils communs aux modèles d'affiche « J'y serai ! » (format story 1080 × 1920, dessin
 * dans le navigateur) : types, chargement des images et de la police, formes du décor,
 * photo, partenaires.
 */
import { AFFICHE, couperLignes, estCompact, grillePartenaires, placerPhoto, type Recadrage, type ZonePhoto } from "@/lib/affiche";

import { preparerLogo } from "./partenaire/preparerLogo";

export const W = AFFICHE.largeur;
export const H = AFFICHE.hauteur;

export const VERT_FONCE = "#0b3d2b";
export const VERT_NUIT = "#06261b";
export const VERT = "#2e7d32";
export const VERT_CLAIR = "#66bb6a";
export const TEAL = "#00897b";
export const ORANGE = "#ff9800";
export const NOIR = "#0c0c0c";
export const BLANC = "#ffffff";

export type Ctx = CanvasRenderingContext2D;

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
  /** Rôle imprimé dans la pastille ; vide : pas de pastille (affiches des partenaires) */
  role: string;
  panel?: string;
  /** Libellé devant `panel` (défaut « Panel ») ; « Formation » sur les affiches des formateurs. */
  libellePanel?: string;
  /** Texte du bandeau (défaut « J'Y SERAI ! ») ; « FORMATION » sur les affiches des formateurs. */
  bandeau?: string;
  /** Liste des panels de l'édition, sous l'identité (affiches des partenaires) */
  panels?: readonly string[];
  /** Contacts imprimés sous les panels (affiches des partenaires) */
  contacts?: { email: string; telephone: string };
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
          // Bandes unies autour du logo rognées (miniatures de vidéo, marges) : voir preparerLogo
          const logo = preparerLogo(await chargerImage(p.logo));
          return { image: logo.image, nom: p.nom, largeur: logo.largeur || p.largeur || 300, hauteur: logo.hauteur || p.hauteur || 200 };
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

/** Générateur pseudo-aléatoire à graine : le décor est identique à chaque rendu. */
export function hasard(graine: number) {
  let s = graine >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function police(ctx: Ctx, r: RessourcesAffiche, graisse: number, taille: number, espacement = 0) {
  ctx.font = `${graisse} ${taille}px ${r.police}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espacement}px`;
}

export function rectArrondi(ctx: Ctx, x: number, y: number, l: number, h: number, rayon: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, l, h, rayon);
}

export function dessinerImage(ctx: Ctx, img: ImageAffiche, x: number, y: number, l: number, h: number) {
  const e = Math.min(l / img.largeur, h / img.hauteur);
  const lw = img.largeur * e;
  const lh = img.hauteur * e;
  ctx.drawImage(img.image, x + (l - lw) / 2, y + (h - lh) / 2, lw, lh);
}

export function texteCentre(ctx: Ctx, texte: string, y: number, x = W / 2) {
  ctx.textAlign = "center";
  ctx.fillText(texte, x, y);
}

export function halo(ctx: Ctx, x: number, y: number, r: number, couleur: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, couleur);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Feuille-circuit (boîte locale 114 × 200, pointe en bas), comme sur le certificat FODR-5. */
export function feuilleCircuit(ctx: Ctx, x: number, y: number, echelle: number, angle: number, opacite = 1, nervure = VERT_FONCE) {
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

  ctx.strokeStyle = nervure;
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
  ctx.fillStyle = nervure;
  for (const [px, py] of [[32, 104], [84, 70], [36, 52], [82, 145], [57, 24]]) {
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Réseau de neurones discret (nœuds reliés), dans une zone. */
export function reseau(
  ctx: Ctx,
  zone: { x: number; y: number; l: number; h: number },
  n: number,
  graine: number,
  opacite: number,
  couleur = BLANC,
) {
  const alea = hasard(graine);
  const noeuds = Array.from({ length: n }, () => ({ x: zone.x + alea() * zone.l, y: zone.y + alea() * zone.h }));
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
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
    ctx.globalAlpha = Math.min(1, opacite * 2.2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Piste de circuit : segments à angles droits terminés par une pastille. */
export function piste(ctx: Ctx, points: [number, number][], couleur: string, opacite: number, epaisseur = 3) {
  ctx.save();
  ctx.globalAlpha = opacite;
  ctx.strokeStyle = couleur;
  ctx.lineWidth = epaisseur;
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  const [fx, fy] = points[points.length - 1];
  ctx.beginPath();
  ctx.arc(fx, fy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function pictoCalendrier(ctx: Ctx, x: number, y: number, couleur = ORANGE) {
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = 4;
  rectArrondi(ctx, x, y + 6, 44, 40, 8);
  ctx.stroke();
  ctx.fillRect(x, y + 6, 44, 12);
  ctx.fillRect(x + 10, y, 4, 12);
  ctx.fillRect(x + 30, y, 4, 12);
  ctx.restore();
}

export function pictoLieu(ctx: Ctx, x: number, y: number, couleur = ORANGE, trou = VERT_FONCE) {
  ctx.save();
  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.arc(x + 22, y + 18, 18, Math.PI, 0);
  ctx.lineTo(x + 22, y + 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = trou;
  ctx.beginPath();
  ctx.arc(x + 22, y + 18, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function pictoEnveloppe(ctx: Ctx, x: number, y: number, s: number, trou = BLANC) {
  ctx.save();
  ctx.fillStyle = ORANGE;
  rectArrondi(ctx, x, y + s * 0.15, s, s * 0.72, s * 0.1);
  ctx.fill();
  ctx.strokeStyle = trou;
  ctx.lineWidth = s * 0.08;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x + s * 0.12, y + s * 0.3);
  ctx.lineTo(x + s / 2, y + s * 0.58);
  ctx.lineTo(x + s * 0.88, y + s * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function pictoTelephone(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.rotate((-35 * Math.PI) / 180);
  ctx.fillStyle = ORANGE;
  // Combiné : deux écouteurs reliés par une poignée courbe
  ctx.lineWidth = s * 0.2;
  ctx.strokeStyle = ORANGE;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, -s * 0.05, s * 0.36, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();
  rectArrondi(ctx, -s * 0.46, -s * 0.48, s * 0.3, s * 0.22, s * 0.06);
  ctx.fill();
  rectArrondi(ctx, -s * 0.46, s * 0.16, s * 0.3, s * 0.22, s * 0.06);
  ctx.fill();
  ctx.restore();
}

/* ---------- Photo ---------- */

/**
 * Photo (ou silhouette « Ta photo ici ») découpée par la forme que trace `chemin`,
 * cadrée dans `zone` selon le recadrage choisi.
 */
export function dessinerPhoto(
  ctx: Ctx,
  r: RessourcesAffiche,
  d: DonneesAffiche,
  zone: ZonePhoto,
  chemin: () => void,
  vide: { fond: string; silhouette: string; texte: string; derriere?: string },
) {
  const cx = zone.x + zone.l / 2;
  const cy = zone.y + zone.h / 2;
  ctx.save();
  chemin();
  ctx.clip();
  if (d.photo) {
    const p = placerPhoto(d.photo, d.photo, zone);
    if (p.l < zone.l || p.h < zone.h) {
      // Photo dézoomée : fond uni, puis la même photo agrandie et floutée (si le navigateur sait flouter)
      ctx.fillStyle = vide.derriere ?? vide.fond;
      ctx.fillRect(zone.x, zone.y, zone.l, zone.h);
      if ("filter" in ctx) {
        const couvre = placerPhoto(d.photo, { zoom: 1, dx: 0, dy: 0 }, zone);
        ctx.save();
        ctx.filter = "blur(28px)";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(d.photo.image, cx - couvre.l / 2 - 40, cy - couvre.h / 2 - 40, couvre.l + 80, couvre.h + 80);
        ctx.restore();
      }
    }
    ctx.drawImage(d.photo.image, cx - p.l / 2 + p.dx, cy - p.h / 2 + p.dy, p.l, p.h);
  } else {
    const k = Math.min(zone.l, zone.h) / 500;
    ctx.fillStyle = vide.fond;
    ctx.fillRect(zone.x, zone.y, zone.l, zone.h);
    ctx.fillStyle = vide.silhouette;
    ctx.beginPath();
    ctx.arc(cx, cy - 60 * k, 92 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 210 * k, 190 * k, 150 * k, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = vide.texte;
    police(ctx, r, 600, 30);
    texteCentre(ctx, "Ta photo ici", cy + 100 * k, cx);
  }
  ctx.restore();
}

/* ---------- Partenaires ---------- */

export const TITRE_PARTENAIRES = 36;

/** Écart entre les logos : resserré quand ils sont nombreux. */
function ecartLogos(n: number): number {
  return estCompact(n) ? 6 : 12;
}
const MARGE_CARTE = 18;

/** Hauteur de la carte des partenaires : juste ce qu'il faut, sans dépasser `hauteurMax`. */
export function hauteurCartePartenaires(n: number, largeur: number, hauteurMax: number): number {
  if (n === 0) return 0;
  hauteurMax = Math.max(hauteurMax, 90);
  const cases = grillePartenaires(n, { x: 0, y: 0, l: largeur - 48, h: hauteurMax - MARGE_CARTE * 2 }, ecartLogos(n));
  const haut = Math.min(...cases.map((c) => c.y));
  const bas = Math.max(...cases.map((c) => c.y + c.h));
  return Math.min(hauteurMax, bas - haut + MARGE_CARTE * 2);
}

/** Titre « NOS PARTENAIRES » puis carte blanche des logos (`y` : haut du titre). */
export function blocPartenaires(
  ctx: Ctx,
  r: RessourcesAffiche,
  o: { x: number; y: number; l: number; hauteurCarte: number; titre: string; bordure?: string; rayon?: number; aligne?: "center" | "left" },
) {
  ctx.fillStyle = o.titre;
  police(ctx, r, 600, 24, 8);
  if (o.aligne === "left") {
    ctx.textAlign = "left";
    ctx.fillText("NOS PARTENAIRES", o.x, o.y + 20);
  } else texteCentre(ctx, "NOS PARTENAIRES", o.y + 20, o.x + o.l / 2);
  const carte = { x: o.x, y: o.y + TITRE_PARTENAIRES, l: o.l, h: o.hauteurCarte };
  ctx.fillStyle = BLANC;
  rectArrondi(ctx, carte.x, carte.y, carte.l, carte.h, o.rayon ?? 24);
  ctx.fill();
  if (o.bordure) {
    ctx.strokeStyle = o.bordure;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const zone = { x: carte.x + 24, y: carte.y + MARGE_CARTE, l: carte.l - 48, h: carte.h - MARGE_CARTE * 2 };
  const n = r.partenaires.length;
  const cases = grillePartenaires(n, zone, ecartLogos(n));
  r.partenaires.forEach((p, i) => {
    const c = cases[i];
    const marge = c.l * (estCompact(n) ? 0.05 : 0.08);
    dessinerImage(ctx, p, c.x + marge, c.y + marge, c.l - marge * 2, c.h - marge * 2);
  });
}

/* ---------- Panels et contacts (affiches des partenaires) ---------- */

export type CouleursBloc = { carte: string; bordure: string; titre: string; texte: string; numero: string; chiffre: string };

/**
 * Carte « PANELS » (liste numérotée) puis ligne des contacts, centrées sur la largeur de l'affiche.
 * Avec `dessiner` à false, ne fait que mesurer : renvoie la hauteur occupée (0 si rien à afficher).
 */
export function panelsEtContacts(ctx: Ctx, r: RessourcesAffiche, d: DonneesAffiche, y: number, c: CouleursBloc, dessiner: boolean): number {
  const panels = (d.panels ?? []).filter((p) => p.trim());
  const liste = [
    d.contacts?.email.trim() ? { type: "email", texte: d.contacts.email.trim() } : null,
    d.contacts?.telephone.trim() ? { type: "telephone", texte: d.contacts.telephone.trim() } : null,
  ].filter((x) => x !== null);
  if (panels.length === 0 && liste.length === 0) return 0;

  const x0 = 60;
  const largeur = W - 120;
  let bas = y;

  if (panels.length) {
    police(ctx, r, 600, 25);
    const lignes = panels.map((p) => couperLignes(p, (t) => ctx.measureText(t).width, largeur - 120, 2));
    const pas = 31;
    const hauteur = 64 + lignes.reduce((s, l) => s + l.length * pas, 0) + (panels.length - 1) * 14 + 22;
    if (dessiner) {
      ctx.fillStyle = c.carte;
      rectArrondi(ctx, x0, y, largeur, hauteur, 24);
      ctx.fill();
      ctx.strokeStyle = c.bordure;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = c.titre;
      police(ctx, r, 800, 22, 8);
      texteCentre(ctx, "PANELS", y + 44);
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      let yl = y + 64;
      lignes.forEach((l, i) => {
        // Pastille numérotée, puis le titre du panel (2 lignes au plus)
        ctx.fillStyle = c.numero;
        ctx.beginPath();
        ctx.arc(x0 + 46, yl + 14, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.chiffre;
        police(ctx, r, 800, 20);
        texteCentre(ctx, String(i + 1), yl + 21, x0 + 46);
        ctx.fillStyle = c.texte;
        police(ctx, r, 600, 25);
        ctx.textAlign = "left";
        l.forEach((t, k) => ctx.fillText(t, x0 + 82, yl + 23 + k * pas, largeur - 120));
        yl += l.length * pas + 14;
      });
    }
    bas = y + hauteur;
  }

  if (liste.length) {
    const yc = bas + (panels.length ? 22 : 0);
    if (dessiner) {
      police(ctx, r, 600, 27);
      const s = 34;
      const morceaux = liste.map((m) => ({ ...m, l: s + 14 + ctx.measureText(m.texte).width }));
      const ecart = 48;
      const total = morceaux.reduce((t, m) => t + m.l, 0) + ecart * (morceaux.length - 1);
      let x = (W - Math.min(total, largeur)) / 2;
      for (const m of morceaux) {
        if (m.type === "email") pictoEnveloppe(ctx, x, yc + 4, s, c.chiffre);
        else pictoTelephone(ctx, x, yc + 4, s);
        ctx.fillStyle = c.texte;
        police(ctx, r, 600, 27);
        ctx.textAlign = "left";
        ctx.fillText(m.texte, x + s + 14, yc + 31, largeur);
        x += m.l + ecart;
      }
    }
    bas = yc + 42;
  }
  return bas - y;
}
