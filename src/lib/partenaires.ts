import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";

/** Étiquette de cache des partenaires de l'accueil, invalidée par l'administration. */
export const TAG_PARTENAIRES = "partenaires-publics";

export type PartenairePublic = { id: string; nom: string; url?: string; logo: string; largeur: number; hauteur: number };

/** Adresse du logo ; `v` change à chaque modification, pour que les caches suivent. */
export function urlLogo(p: { id: string; updatedAt: Date }): string {
  return `/api/partenaires/${p.id}/logo?v=${p.updatedAt.getTime().toString(36)}`;
}

/** Partenaires visibles, dans l'ordre choisi. En cas d'erreur de base, liste vide : l'accueil reste affiché. */
export async function partenairesPublics(): Promise<PartenairePublic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_PARTENAIRES);
  try {
    const liste = await prisma.partenaire.findMany({
      where: { visible: true },
      orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, siteWeb: true, logoLargeur: true, logoHauteur: true, updatedAt: true },
    });
    return liste.map((p) => ({
      id: p.id,
      nom: p.nom,
      url: p.siteWeb ?? undefined,
      logo: urlLogo(p),
      largeur: p.logoLargeur,
      hauteur: p.logoHauteur,
    }));
  } catch {
    return [];
  }
}
