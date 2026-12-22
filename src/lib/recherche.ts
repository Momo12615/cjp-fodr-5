/**
 * Recherche publique des certificats par nom.
 *
 * Garde-fous (la liste des participants ne doit pas pouvoir être aspirée) :
 *  - au moins 3 caractères utiles ;
 *  - au plus RESULTATS_MAX résultats ;
 *  - tous les mots saisis doivent figurer dans le nom (« diallo » seul ramène
 *    peu de lignes, « mamadou diallo » encore moins) ;
 *  - un numéro de téléphone n'est cherché que complet et exact (jamais un morceau) ;
 *  - limitation du nombre de requêtes par adresse IP (route /api/recherche), plus stricte pour les numéros.
 */

import { normaliserTelephone } from "./telephone";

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

/** La saisie ressemble à un numéro : seulement des chiffres et séparateurs, au moins 6 chiffres. */
export function ressembleATelephone(texte: string): boolean {
  const t = texte.trim();
  return /^[\d\s().+-]+$/.test(t) && t.replace(/\D/g, "").length >= 6;
}

export type RequeteAnalysee =
  | { type: "code"; code: string }
  | { type: "telephone"; telephone: string }
  | { type: "telephone-invalide" }
  | { type: "nom"; mots: string[] }
  | { type: "trop-court" };

export function analyserRequete(brute: string): RequeteAnalysee {
  const code = lireCode(brute);
  if (code) return { type: "code", code };
  if (ressembleATelephone(brute)) {
    const telephone = normaliserTelephone(brute.slice(0, 40));
    return telephone ? { type: "telephone", telephone } : { type: "telephone-invalide" };
  }
  const normalisee = normaliserNom(brute.slice(0, 120));
  if (normalisee.replace(/[ '-]/g, "").length < LONGUEUR_MIN) return { type: "trop-court" };
  const mots = [...new Set(normalisee.split(" ").filter((m) => m.length >= 2))].slice(0, MOTS_MAX);
  if (mots.length === 0) return { type: "trop-court" };
  return { type: "nom", mots };
}
