/**
 * Logos des partenaires : vérification du fichier envoyé et du site web.
 * Sans accès au réseau ni à la base : testable seul.
 */
import { dimensions } from "./images";

export const TAILLE_MAX_LOGO = 1024 * 1024; // 1 Mo

export const TYPES_PARTENAIRE = {
  INSTITUTIONNEL: "Institutionnel",
  SPONSOR: "Sponsor",
  TECHNIQUE: "Partenaire technique",
  MEDIA: "Média",
  AUTRE: "Autre",
} as const;

export type TypePartenaire = keyof typeof TYPES_PARTENAIRE;

export type LogoAnalyse = { type: string; extension: string; largeur: number; hauteur: number };

/** Dimensions déclarées par un SVG (width/height, sinon viewBox). */
function dimensionsSvg(texte: string): { largeur: number; hauteur: number } {
  const balise = /<svg\b[^>]*>/i.exec(texte)?.[0] ?? "";
  const attr = (nom: string) => new RegExp(`\\b${nom}\\s*=\\s*["']\\s*([\\d.]+)`, "i").exec(balise)?.[1];
  const l = Number(attr("width"));
  const h = Number(attr("height"));
  if (l > 0 && h > 0) return { largeur: Math.round(l), hauteur: Math.round(h) };
  const vb = /\bviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(balise);
  if (vb && Number(vb[1]) > 0 && Number(vb[2]) > 0) return { largeur: Math.round(Number(vb[1])), hauteur: Math.round(Number(vb[2])) };
  return { largeur: 400, hauteur: 200 };
}

/**
 * Reconnaît le format au contenu (pas à l'extension ni au type annoncé par le navigateur).
 * PNG, JPEG, WebP, ou SVG sans script ni gestionnaire d'événement.
 */
export function analyserLogo(octets: Uint8Array): { ok: true; logo: LogoAnalyse } | { ok: false; erreur: string } {
  if (octets.length === 0) return { ok: false, erreur: "Choisissez le logo." };
  if (octets.length > TAILLE_MAX_LOGO) return { ok: false, erreur: "Le logo dépasse 1 Mo." };
  const tampon = Buffer.from(octets);

  if (tampon.length > 8 && tampon.readUInt32BE(0) === 0x89504e47) {
    const d = dimensions(tampon);
    if (d) return { ok: true, logo: { type: "image/png", extension: "png", ...d } };
  }
  if (tampon[0] === 0xff && tampon[1] === 0xd8) {
    const d = dimensions(tampon);
    if (d) return { ok: true, logo: { type: "image/jpeg", extension: "jpg", ...d } };
  }
  if (tampon.toString("ascii", 0, 4) === "RIFF" && tampon.toString("ascii", 8, 12) === "WEBP") {
    const d = dimensions(tampon);
    if (d) return { ok: true, logo: { type: "image/webp", extension: "webp", ...d } };
  }

  const debut = tampon.toString("utf8", 0, Math.min(tampon.length, 2048)).replace(/^\uFEFF/, "").trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg\b/i.test(debut)) {
    const texte = tampon.toString("utf8");
    // Un SVG peut contenir du code : on refuse tout ce qui pourrait s'exécuter.
    if (/<script\b|\son[a-z]+\s*=|javascript:|<foreignObject\b|<iframe\b|<embed\b|<object\b/i.test(texte)) {
      return { ok: false, erreur: "Ce SVG contient du code (script) : exportez-le en PNG ou en SVG simple." };
    }
    return { ok: true, logo: { type: "image/svg+xml", extension: "svg", ...dimensionsSvg(texte) } };
  }
  return { ok: false, erreur: "Format non reconnu : PNG, JPEG, WebP ou SVG." };
}

/** « exemple.com » → « https://exemple.com » ; null si vide ; « invalide » si ce n'est pas une adresse web. */
export function normaliserSiteWeb(saisie: string): string | null | "invalide" {
  const v = saisie.trim();
  if (!v) return null;
  const avecSchema = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(avecSchema);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "invalide";
    if (!u.hostname.includes(".") || u.username || u.password) return "invalide";
    return u.toString().replace(/\/$/, "");
  } catch {
    return "invalide";
  }
}
