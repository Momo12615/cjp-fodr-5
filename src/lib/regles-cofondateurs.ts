/** Règles des fiches co-fondateurs, communes au formulaire (navigateur) et aux actions (serveur). */

export const LIMITES_COFONDATEUR = { nom: 80, role: 60, parcours: 90, bio: 240 } as const;

export type SaisieCoFondateur = { nom: string; role: string; parcours: string; bio: string; visible: boolean };
export type ErreursCoFondateur = Partial<Record<"nom" | "role" | "parcours" | "bio" | "photo" | "general", string>>;

export function validerCoFondateur(s: SaisieCoFondateur): ErreursCoFondateur {
  const erreurs: ErreursCoFondateur = {};
  const L = LIMITES_COFONDATEUR;
  if (s.nom.length < 2) erreurs.nom = "Le nom est obligatoire.";
  else if (s.nom.length > L.nom) erreurs.nom = `${L.nom} caractères au plus.`;
  if (s.role.length < 2) erreurs.role = "Indiquez son rôle (ex. Co-fondateur, Premier président).";
  else if (s.role.length > L.role) erreurs.role = `${L.role} caractères au plus.`;
  if (s.parcours.length > L.parcours) erreurs.parcours = `${L.parcours} caractères au plus.`;
  if (s.bio.length > L.bio) erreurs.bio = `${L.bio} caractères au plus.`;
  return erreurs;
}
