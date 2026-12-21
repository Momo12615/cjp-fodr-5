/**
 * L'aperçu permet de générer un certificat avec n'importe quel nom : c'est
 * exactement la faille de l'ancienne appli Flask. Il est donc coupé en
 * production, sauf activation explicite (APERCU_ACTIVE=1) pour un test ponctuel.
 */
export function apercuActive(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.APERCU_ACTIVE === "1";
}

export const LIMITES = { nom: 80, formation: 250, evenement: 40 } as const;

export type DemandeApercu = { nom: string; formation: string; evenement: string | null; dateDebut: Date; dateFin: Date };

/** Lit et vérifie les paramètres d'un aperçu (?nom=…&formation=…&debut=…&fin=…&evenement=…). */
export function lireDemandeApercu(
  p: URLSearchParams,
  mettreEnForme: (nom: string) => string,
): { ok: true; demande: DemandeApercu } | { ok: false; erreurs: string[] } {
  const nom = mettreEnForme(p.get("nom") ?? "");
  const formation = (p.get("formation") ?? "").trim();
  const evenement = (p.get("evenement") ?? "").trim();
  const dateDebut = new Date(p.get("debut") ?? "");
  const dateFin = new Date(p.get("fin") || p.get("debut") || "");

  const erreurs: string[] = [];
  if (!nom) erreurs.push("Le nom est obligatoire.");
  if (nom.length > LIMITES.nom) erreurs.push(`Le nom dépasse ${LIMITES.nom} caractères.`);
  if (!formation) erreurs.push("La formation est obligatoire.");
  if (formation.length > LIMITES.formation) erreurs.push(`La formation dépasse ${LIMITES.formation} caractères.`);
  if (evenement.length > LIMITES.evenement) erreurs.push(`L’événement dépasse ${LIMITES.evenement} caractères.`);
  if (Number.isNaN(dateDebut.getTime()) || Number.isNaN(dateFin.getTime())) erreurs.push("Dates invalides.");
  else if (dateFin < dateDebut) erreurs.push("La date de fin précède la date de début.");
  if (erreurs.length) return { ok: false, erreurs };
  return { ok: true, demande: { nom, formation, evenement: evenement || null, dateDebut, dateFin } };
}
