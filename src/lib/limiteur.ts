/**
 * Limitation simple du nombre de requêtes (fenêtre glissante, en mémoire).
 *
 * Limite : la mémoire est propre à chaque instance du serveur. C'est suffisant
 * sur un serveur unique (Render) ; sur une plateforme à instances multiples
 * (Vercel), il faudra un stockage partagé (Upstash Redis, par exemple).
 */
type Fenetre = { horodatages: number[] };

const fenetres = new Map<string, Fenetre>();
let dernierMenage = Date.now();

export function autoriser(cle: string, max: number, dureeMs: number): { ok: boolean; reessayerDans: number } {
  const maintenant = Date.now();

  // Ménage périodique pour ne pas accumuler les adresses
  if (maintenant - dernierMenage > 60_000) {
    for (const [k, f] of fenetres) if (!f.horodatages.some((t) => maintenant - t < dureeMs)) fenetres.delete(k);
    dernierMenage = maintenant;
  }

  const f = fenetres.get(cle) ?? { horodatages: [] };
  f.horodatages = f.horodatages.filter((t) => maintenant - t < dureeMs);
  if (f.horodatages.length >= max) {
    fenetres.set(cle, f);
    return { ok: false, reessayerDans: Math.ceil((dureeMs - (maintenant - f.horodatages[0])) / 1000) };
  }
  f.horodatages.push(maintenant);
  fenetres.set(cle, f);
  return { ok: true, reessayerDans: 0 };
}

/** Adresse du visiteur (derrière le proxy de l'hébergeur). */
export function adresseClient(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "inconnue";
}
