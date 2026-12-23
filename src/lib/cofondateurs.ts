import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";

/** Étiquette de cache des co-fondateurs de l'accueil, invalidée par l'administration. */
export const TAG_COFONDATEURS = "cofondateurs-publics";

export type CoFondateurPublic = {
  id: string;
  nom: string;
  role: string;
  parcours: string | null;
  bio: string | null;
  photo: string | null;
};

/** Adresse de la photo ; `v` change à chaque modification, pour que les caches suivent. */
export function urlPhotoCoFondateur(f: { id: string; updatedAt: Date; photoCle: string | null }): string | null {
  if (!f.photoCle) return null;
  return `/api/cofondateurs/${f.id}/photo?v=${f.updatedAt.getTime().toString(36)}`;
}

/** Co-fondateurs visibles, dans l'ordre choisi. En cas d'erreur de base, liste vide : l'accueil reste affiché. */
export async function cofondateursPublics(): Promise<CoFondateurPublic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_COFONDATEURS);
  try {
    const liste = await prisma.coFondateur.findMany({
      where: { visible: true },
      orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, role: true, parcours: true, bio: true, photoCle: true, updatedAt: true },
    });
    return liste.map((f) => ({
      id: f.id,
      nom: f.nom,
      role: f.role,
      parcours: f.parcours,
      bio: f.bio,
      photo: urlPhotoCoFondateur(f),
    }));
  } catch {
    return [];
  }
}
