import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { TAG_FORMATIONS } from "./accueil";
import { prisma } from "./db";
import { CHAMPS_EDITION, TAG_EDITION, versEdition } from "./editions";
import { construireParcours, type EtapeParcours } from "./regles-parcours";
import { PARCOURS } from "./site";

/** Éditions passées, pour « Notre parcours ». Base indisponible : l'historique de site.ts seul, le temps d'un nouvel essai. */
export async function parcours(): Promise<EtapeParcours[]> {
  "use cache";
  cacheTag(TAG_EDITION, TAG_FORMATIONS);
  const aujourdhui = new Date().toISOString().slice(0, 10);
  try {
    const lignes = await prisma.edition.findMany({
      where: { fin: { lt: new Date(`${aujourdhui}T00:00:00Z`) } },
      select: {
        ...CHAMPS_EDITION,
        participants: true,
        citation: true,
        citationAuteur: true,
        photos: { orderBy: { createdAt: "asc" }, select: { id: true, photoLargeur: true, photoHauteur: true } },
      },
    });
    const editions = await Promise.all(
      lignes.map(async (l) => {
        const [formations, inscrits] = await Promise.all([
          prisma.formation.count({ where: { evenement: l.code } }),
          prisma.inscription.count({ where: { statut: { notIn: ["REFUSEE", "ABSENT"] }, formation: { evenement: l.code } } }),
        ]);
        return {
          ...versEdition(l),
          participants: l.participants,
          citation: l.citation,
          citationAuteur: l.citationAuteur,
          photos: l.photos.map((p) => ({ id: p.id, largeur: p.photoLargeur, hauteur: p.photoHauteur })),
          formations,
          inscrits,
        };
      }),
    );
    cacheLife("hours");
    return construireParcours(PARCOURS, editions, aujourdhui);
  } catch {
    cacheLife("minutes");
    return PARCOURS;
  }
}
