/**
 * Qui reçoit un certificat : les inscriptions « Validée » ou « Présent » qui n'en ont pas encore.
 * « En attente », « Refusée » et « Absent » sont exclues. Un certificat révoqué compte comme existant :
 * on ne le redélivre pas automatiquement.
 */
export const STATUTS_ELIGIBLES = ["VALIDEE", "PRESENT"] as const;

export const filtreEligible = {
  statut: { in: [...STATUTS_ELIGIBLES] },
  certificat: { is: null },
};

export function estEligible(statut: string, aDejaUnCertificat: boolean): boolean {
  return !aDejaUnCertificat && (STATUTS_ELIGIBLES as readonly string[]).includes(statut);
}

/** La formation n'est pas encore terminée (dernier jour non passé) : on prévient avant de délivrer. */
export function formationEnCours(dateFin: Date, maintenant: Date): boolean {
  const lendemain = Date.UTC(dateFin.getUTCFullYear(), dateFin.getUTCMonth(), dateFin.getUTCDate() + 1);
  return maintenant.getTime() < lendemain;
}
