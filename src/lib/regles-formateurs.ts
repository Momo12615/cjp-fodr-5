/** Règles des fiches formateurs, communes au formulaire (navigateur) et aux actions (serveur). */

export const LIMITES_FORMATEUR = { nom: 80, specialite: 70, fonction: 80, bio: 220 } as const;

export type SaisieFormateur = { nom: string; specialite: string; fonction: string; bio: string; visible: boolean };
export type ErreursFormateur = Partial<Record<"nom" | "specialite" | "fonction" | "bio" | "photo" | "general", string>>;

export function validerFormateur(s: SaisieFormateur): ErreursFormateur {
  const erreurs: ErreursFormateur = {};
  const L = LIMITES_FORMATEUR;
  if (s.nom.length < 2) erreurs.nom = "Le nom est obligatoire.";
  else if (s.nom.length > L.nom) erreurs.nom = `${L.nom} caractères au plus.`;
  if (s.specialite.length < 2) erreurs.specialite = "Indiquez la spécialité (ex. Développement mobile).";
  else if (s.specialite.length > L.specialite) erreurs.specialite = `${L.specialite} caractères au plus.`;
  if (s.fonction.length > L.fonction) erreurs.fonction = `${L.fonction} caractères au plus.`;
  if (s.bio.length > L.bio) erreurs.bio = `${L.bio} caractères au plus.`;
  return erreurs;
}

/** « Mamadou Alpha Diallo » → « MD » (première et dernière initiale), pour l'avatar sans photo. */
export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "?";
  const derniere = mots.length > 1 ? mots.at(-1)![0] : "";
  return (mots[0][0] + derniere).toLocaleUpperCase("fr-FR");
}
