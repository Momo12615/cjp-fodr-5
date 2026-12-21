import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";
import { estModele, MODELE_PAR_DEFAUT, type IdModele } from "./pdf/modeles";

/** Étiquette de cache des réglages, invalidée quand l'administration les change. */
export const TAG_REGLAGES = "reglages";

export type ReglagesPlateforme = { modeleCertificat: IdModele; telechargementsOuverts: boolean };

const PAR_DEFAUT: ReglagesPlateforme = { modeleCertificat: MODELE_PAR_DEFAUT, telechargementsOuverts: true };

/** Lecture brute (sans cache), pour l'administration. Ligne absente : valeurs par défaut. */
export async function lireReglagesDirect(): Promise<ReglagesPlateforme> {
  const r = await prisma.reglages.findUnique({ where: { id: "global" } });
  if (!r) return PAR_DEFAUT;
  return {
    modeleCertificat: estModele(r.modeleCertificat) ? r.modeleCertificat : MODELE_PAR_DEFAUT,
    telechargementsOuverts: r.telechargementsOuverts,
  };
}

/** Réglages pour les pages publiques et le téléchargement (mis en cache, invalidés par TAG_REGLAGES). */
export async function lireReglages(): Promise<ReglagesPlateforme> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_REGLAGES);
  try {
    return await lireReglagesDirect();
  } catch {
    return PAR_DEFAUT;
  }
}

export async function enregistrerReglages(modif: Partial<ReglagesPlateforme>): Promise<void> {
  await prisma.reglages.upsert({
    where: { id: "global" },
    create: { id: "global", ...modif },
    update: modif,
  });
}
