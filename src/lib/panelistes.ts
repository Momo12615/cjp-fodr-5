import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";
import { EVENEMENT } from "./site";

/** Étiquette de cache des panélistes de l'accueil, invalidée par l'administration. */
export const TAG_PANELISTES = "panelistes-publics";

export type PanelistePublic = {
  id: string;
  nom: string;
  fonction: string | null;
  bio: string | null;
  panel: string;
  evenement: string;
  moderateur: boolean;
  photo: string | null;
};

/** Adresse de la photo ; `v` change à chaque modification, pour que les caches suivent. */
export function urlPhotoPaneliste(p: { id: string; updatedAt: Date; photoCle: string | null }): string | null {
  if (!p.photoCle) return null;
  return `/api/panelistes/${p.id}/photo?v=${p.updatedAt.getTime().toString(36)}`;
}

/** Panélistes visibles de l'édition en cours. En cas d'erreur de base, liste vide : l'accueil reste affiché. */
export async function panelistesPublics(): Promise<PanelistePublic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_PANELISTES);
  try {
    const liste = await prisma.paneliste.findMany({
      where: { visible: true, evenement: EVENEMENT.code },
      orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, fonction: true, bio: true, panel: true, evenement: true, moderateur: true, photoCle: true, updatedAt: true },
    });
    return liste.map(({ photoCle, updatedAt, ...p }) => ({ ...p, photo: urlPhotoPaneliste({ id: p.id, photoCle, updatedAt }) }));
  } catch {
    return [];
  }
}
