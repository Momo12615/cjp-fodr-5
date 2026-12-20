/**
 * L'aperçu permet de générer un certificat avec n'importe quel nom : c'est
 * exactement la faille de l'ancienne appli Flask. Il est donc coupé en
 * production, sauf activation explicite (APERCU_ACTIVE=1) pour un test ponctuel.
 */
export function apercuActive(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.APERCU_ACTIVE === "1";
}

export const LIMITES = { nom: 80, formation: 250, evenement: 40 } as const;
