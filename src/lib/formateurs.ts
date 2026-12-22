import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";

/** Étiquette de cache des formateurs de l'accueil, invalidée par l'administration. */
export const TAG_FORMATEURS = "formateurs-publics";

export type FormateurPublic = { id: string; nom: string; specialite: string; bio: string | null; photo: string | null };

/** Adresse de la photo ; `v` change à chaque modification, pour que les caches suivent. */
export function urlPhotoFormateur(f: { id: string; updatedAt: Date; photoCle: string | null }): string | null {
  if (!f.photoCle) return null;
  return `/api/formateurs/${f.id}/photo?v=${f.updatedAt.getTime().toString(36)}`;
}

/** Formateurs visibles, dans l'ordre choisi. En cas d'erreur de base, liste vide : l'accueil reste affiché. */
export async function formateursPublics(): Promise<FormateurPublic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FORMATEURS);
  try {
    const liste = await prisma.formateur.findMany({
      where: { visible: true },
      orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, specialite: true, bio: true, photoCle: true, updatedAt: true },
    });
    return liste.map((f) => ({ id: f.id, nom: f.nom, specialite: f.specialite, bio: f.bio, photo: urlPhotoFormateur(f) }));
  } catch {
    return [];
  }
}
