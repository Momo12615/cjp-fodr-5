/**
 * Formulation française de la période d'une formation, pour le texte du certificat.
 * Remplace la date codée en dur « 15 au 16 mai 2026 » de l'ancien générateur.
 *
 * Les dates sont lues en UTC : une date « 2026-05-15 » stockée sans heure
 * reste le 15 mai quel que soit le fuseau du serveur.
 */

const MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function jour(d: Date): string {
  const n = d.getUTCDate();
  return n === 1 ? "1er" : String(n);
}

function mois(d: Date): string {
  return MOIS[d.getUTCMonth()];
}

/**
 * Exemples :
 *  - même jour      → « le 15 mai 2026 »
 *  - même mois      → « du 15 au 16 mai 2026 »
 *  - même année     → « du 28 avril au 2 mai 2026 »
 *  - années diff.   → « du 30 décembre 2026 au 2 janvier 2027 »
 */
export function formaterPeriode(debut: Date, fin: Date): string {
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime())) {
    throw new Error("Date de formation invalide");
  }
  if (fin.getTime() < debut.getTime()) {
    throw new Error("La date de fin précède la date de début");
  }

  const memeAnnee = debut.getUTCFullYear() === fin.getUTCFullYear();
  const memeMois = memeAnnee && debut.getUTCMonth() === fin.getUTCMonth();
  const memeJour = memeMois && debut.getUTCDate() === fin.getUTCDate();
  const an = fin.getUTCFullYear();

  if (memeJour) return `le ${jour(debut)} ${mois(debut)} ${an}`;
  if (memeMois) return `du ${jour(debut)} au ${jour(fin)} ${mois(fin)} ${an}`;
  if (memeAnnee) return `du ${jour(debut)} ${mois(debut)} au ${jour(fin)} ${mois(fin)} ${an}`;
  return `du ${jour(debut)} ${mois(debut)} ${debut.getUTCFullYear()} au ${jour(fin)} ${mois(fin)} ${an}`;
}
