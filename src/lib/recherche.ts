/**
 * Recherche publique des certificats par nom.
 *
 * Garde-fous (la liste des participants ne doit pas pouvoir être aspirée) :
 *  - au moins 3 caractères utiles ;
 *  - au plus RESULTATS_MAX résultats ;
 *  - tous les mots saisis doivent figurer dans le nom (« diallo » seul ramène
 *    peu de lignes, « mamadou diallo » encore moins) ;
 *  - limitation du nombre de requêtes par adresse IP (route /api/recherche).
 */

export const LONGUEUR_MIN = 3;
export const RESULTATS_MAX = 8;
export const MOTS_MAX = 6;

/** « Mamadou CHÉRIF  Diallo » → « mamadou cherif diallo » */
export function normaliserNom(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/[’‘`]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9' -]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Code de certificat saisi tel quel (ex. « cjp-26-7k3q9x ») → forme canonique, sinon null. */
export function lireCode(texte: string): string | null {
  const m = /^\s*cjp[-\s]?(\d{2})[-\s]?([a-z0-9]{6})\s*$/i.exec(texte);
  return m ? `CJP-${m[1]}-${m[2].toUpperCase()}` : null;
}

export type RequeteAnalysee =
  | { type: "code"; code: string }
  | { type: "nom"; mots: string[] }
  | { type: "trop-court" };

export function analyserRequete(brute: string): RequeteAnalysee {
  const code = lireCode(brute);
  if (code) return { type: "code", code };
  const normalisee = normaliserNom(brute.slice(0, 120));
  if (normalisee.replace(/[ '-]/g, "").length < LONGUEUR_MIN) return { type: "trop-court" };
  const mots = [...new Set(normalisee.split(" ").filter((m) => m.length >= 2))].slice(0, MOTS_MAX);
  if (mots.length === 0) return { type: "trop-court" };
  return { type: "nom", mots };
}
