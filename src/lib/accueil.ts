import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/db";
import { filtreFormationsPubliques, TAG_EDITION } from "@/lib/editions";

/** Étiquette de cache des données publiques des formations, invalidée par l'administration. */
export const TAG_FORMATIONS = "formations-publiques";

export type FormationPublique = {
  id: string;
  titre: string;
  description: string | null;
  dateDebut: string; // ISO
  dateFin: string;
  evenement: string | null;
  lieu: string | null;
  capacite: number | null;
  inscriptionsOuvertes: boolean;
  /** Pas encore commencée (calculé au moment de la mise en cache). */
  aVenir: boolean;
};

/**
 * Formations à venir ou en cours (fin ≥ aujourd'hui) de l'édition affichée, par date de début.
 * En cas d'erreur de base, liste vide : l'accueil reste affiché.
 */
export async function formationsAVenir(): Promise<FormationPublique[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FORMATIONS, TAG_EDITION);
  const maintenant = new Date();
  const aujourdhui = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate()));
  try {
    const formations = await prisma.formation.findMany({
      where: { dateFin: { gte: aujourdhui }, ...(await filtreFormationsPubliques()) },
      orderBy: [{ dateDebut: "asc" }, { titre: "asc" }],
      take: 24,
      select: {
        id: true,
        titre: true,
        description: true,
        dateDebut: true,
        dateFin: true,
        evenement: true,
        lieu: true,
        capacite: true,
        inscriptionsOuvertes: true,
      },
    });
    return formations.map((f) => ({
      ...f,
      dateDebut: f.dateDebut.toISOString(),
      dateFin: f.dateFin.toISOString(),
      aVenir: f.dateDebut.getTime() > maintenant.getTime(),
    }));
  } catch {
    return [];
  }
}

/** Y a-t-il au moins une formation de l'édition en cours ouverte aux inscriptions ? */
export async function inscriptionsOuvertes(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FORMATIONS, TAG_EDITION);
  try {
    return (await prisma.formation.count({ where: { inscriptionsOuvertes: true, ...(await filtreFormationsPubliques()) } })) > 0;
  } catch {
    return false;
  }
}

export type BilanEdition = { evenement: string; formations: number; certificats: number; annee: number };

/** Bilan des éditions (FODR-4, …) : nombre de formations et de certificats délivrés. */
export async function bilanEditions(): Promise<BilanEdition[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_FORMATIONS);
  try {
    const groupes = await prisma.formation.groupBy({
      by: ["evenement"],
      where: { evenement: { not: null } },
      _count: { _all: true },
      _min: { dateDebut: true },
    });
    const bilans = await Promise.all(
      groupes.map(async (g) => ({
        evenement: g.evenement!,
        formations: g._count._all,
        annee: g._min.dateDebut?.getUTCFullYear() ?? 0,
        certificats: await prisma.certificat.count({
          where: { revoque: false, inscription: { formation: { evenement: g.evenement } } },
        }),
      })),
    );
    return bilans.filter((b) => b.certificats > 0).sort((a, b) => b.annee - a.annee);
  } catch {
    return [];
  }
}
