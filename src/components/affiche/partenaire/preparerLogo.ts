import { analyserLogo } from "@/lib/analyseLogo";

import type { ImageAffiche } from "../outils";

export type LogoAffiche = ImageAffiche & { transparent: boolean };

/** Côté maximal de l'image analysée (rapide) et du logo découpé (net à l'impression). */
const COTE_ANALYSE = 400;
const COTE_MAX = 1400;

/**
 * Prépare le logo d'un partenaire pour l'affiche : rogne les bandes unies autour (noires,
 * blanches ou transparentes) et repère un fond transparent. En cas d'échec (SVG sans taille,
 * navigateur sans canevas…), le logo est rendu tel quel, posé sur la carte blanche.
 */
export function preparerLogo(img: HTMLImageElement): LogoAffiche {
  const L = img.naturalWidth;
  const H = img.naturalHeight;
  const brut: LogoAffiche = { image: img, largeur: L || 300, hauteur: H || 200, transparent: false };
  if (!L || !H) return brut;
  try {
    const e = Math.min(1, COTE_ANALYSE / Math.max(L, H));
    const la = Math.max(1, Math.round(L * e));
    const ha = Math.max(1, Math.round(H * e));
    const analyse = document.createElement("canvas");
    analyse.width = la;
    analyse.height = ha;
    const ca = analyse.getContext("2d", { willReadFrequently: true });
    if (!ca) return brut;
    ca.drawImage(img, 0, 0, la, ha);
    const a = analyserLogo(ca.getImageData(0, 0, la, ha).data, la, ha);

    // Zone utile ramenée à la taille réelle, découpée (et réduite si l'original est très grand)
    const sx = (a.x / la) * L;
    const sy = (a.y / ha) * H;
    const sl = (a.largeur / la) * L;
    const sh = (a.hauteur / ha) * H;
    const r = Math.min(1, COTE_MAX / Math.max(sl, sh));
    const sortie = document.createElement("canvas");
    sortie.width = Math.max(1, Math.round(sl * r));
    sortie.height = Math.max(1, Math.round(sh * r));
    const cs = sortie.getContext("2d");
    if (!cs) return { ...brut, transparent: a.transparent };
    cs.imageSmoothingQuality = "high";
    cs.drawImage(img, sx, sy, sl, sh, 0, 0, sortie.width, sortie.height);
    return { image: sortie, largeur: sortie.width, hauteur: sortie.height, transparent: a.transparent };
  } catch {
    return brut;
  }
}

/**
 * Logo posé au centre d'un carré blanc, pour remplir la zone photo des modèles « J'y serai ! » :
 * `part` = côté du logo par rapport au carré (plus petit pour un cercle, dont les coins sont coupés).
 */
export function logoEnCarre(logo: ImageAffiche, part: number): ImageAffiche {
  const cote = 1000;
  const c = document.createElement("canvas");
  c.width = cote;
  c.height = cote;
  const ctx = c.getContext("2d");
  if (!ctx) return logo;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cote, cote);
  const boite = cote * part;
  const e = Math.min(boite / logo.largeur, boite / logo.hauteur);
  const l = logo.largeur * e;
  const h = logo.hauteur * e;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(logo.image, (cote - l) / 2, (cote - h) / 2, l, h);
  return { image: c, largeur: cote, hauteur: cote };
}

/** Carré blanc portant le nom du partenaire, quand son logo n'a pas pu être chargé. */
export function carreTexte(texte: string, police: string): ImageAffiche {
  const cote = 1000;
  const c = document.createElement("canvas");
  c.width = cote;
  c.height = cote;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cote, cote);
    ctx.fillStyle = "#1a1a1a";
    ctx.textAlign = "center";
    let taille = 120;
    for (; taille > 50; taille -= 6) {
      ctx.font = `800 ${taille}px ${police}`;
      if (ctx.measureText(texte).width <= cote * 0.62) break;
    }
    ctx.fillText(texte, cote / 2, cote / 2 + taille * 0.35, cote * 0.62);
  }
  return { image: c, largeur: cote, hauteur: cote };
}
