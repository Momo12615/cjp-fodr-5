import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";
import { iconePoste, type IconeComite, type PoleComite } from "./organigramme";

/** Étiquette de cache du comité de l'accueil, invalidée par l'administration. */
export const TAG_COMITE = "comite-public";

export type MembrePublic = { id: string; nom: string; poste: string; pole: PoleComite; photo: string | null; icone: IconeComite };

/** Adresse de la photo ; `v` change à chaque modification, pour que les caches suivent. */
export function urlPhoto(m: { id: string; updatedAt: Date; photoCle: string | null }): string | null {
  if (!m.photoCle) return null;
  return `/api/comite/${m.id}/photo?v=${m.updatedAt.getTime().toString(36)}`;
}

/** Membres visibles d'une édition, dans l'ordre choisi. En cas d'erreur de base, liste vide : l'accueil reste affiché. */
export async function comitePublic(evenement: string): Promise<MembrePublic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_COMITE);
  try {
    const liste = await prisma.membreComite.findMany({
      where: { visible: true, evenement },
      orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, poste: true, pole: true, photoCle: true, updatedAt: true },
    });
    return liste.map((m) => ({
      id: m.id,
      nom: m.nom,
      poste: m.poste,
      pole: m.pole,
      photo: urlPhoto(m),
      icone: iconePoste(m.poste, m.pole),
    }));
  } catch {
    return [];
  }
}
