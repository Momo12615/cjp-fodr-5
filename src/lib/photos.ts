/**
 * Photos des membres du comité : vérification du fichier envoyé (sans réseau ni base).
 * Le navigateur réduit la photo avant l'envoi (800 px, JPEG) ; le serveur revérifie tout.
 */
import { dimensions } from "./images";

export const TAILLE_MAX_PHOTO = 1024 * 1024; // 1 Mo, après réduction
/** Côté le plus long après réduction dans le navigateur. */
export const COTE_PHOTO = 800;

export type PhotoAnalyse = { type: string; extension: string; largeur: number; hauteur: number };

/** Reconnaît le format au contenu : PNG, JPEG ou WebP (pas de SVG pour une photo). */
export function analyserPhoto(octets: Uint8Array): { ok: true; photo: PhotoAnalyse } | { ok: false; erreur: string } {
  if (octets.length === 0) return { ok: false, erreur: "Choisissez la photo." };
  if (octets.length > TAILLE_MAX_PHOTO) return { ok: false, erreur: "La photo dépasse 1 Mo." };
  const tampon = Buffer.from(octets);
  const d = dimensions(tampon);
  if (d) {
    if (tampon.length > 8 && tampon.readUInt32BE(0) === 0x89504e47) return { ok: true, photo: { type: "image/png", extension: "png", ...d } };
    if (tampon[0] === 0xff && tampon[1] === 0xd8) return { ok: true, photo: { type: "image/jpeg", extension: "jpg", ...d } };
    if (tampon.toString("ascii", 0, 4) === "RIFF" && tampon.toString("ascii", 8, 12) === "WEBP") {
      return { ok: true, photo: { type: "image/webp", extension: "webp", ...d } };
    }
  }
  return { ok: false, erreur: "Format non reconnu : JPEG, PNG ou WebP." };
}
