import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";
import type { Edition } from "./regles-editions";
import { EVENEMENT } from "./site";

/** Étiquette de cache de l'édition en cours, invalidée par l'onglet Éditions. */
export const TAG_EDITION = "edition-en-cours";

export const CHAMPS_EDITION = {
  code: true,
  edition: true,
  nom: true,
  theme: true,
  sousTheme: true,
  panels: true,
  debut: true,
  fin: true,
  lieu: true,
} as const;

/** Ligne de la base → édition (dates en « AAAA-MM-JJ »). */
export function versEdition(e: Omit<Edition, "debut" | "fin"> & { debut: Date; fin: Date }): Edition {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return {
    code: e.code,
    edition: e.edition,
    nom: e.nom,
    theme: e.theme,
    sousTheme: e.sousTheme,
    panels: e.panels,
    debut: iso(e.debut),
    fin: iso(e.fin),
    lieu: e.lieu,
  };
}

/** Édition en cours, sans cache (administration et envois de formulaires). Aucune choisie : celle de site.ts. */
export async function editionEnCoursDirecte(): Promise<Edition> {
  const r = await prisma.reglages.findUnique({ where: { id: "global" }, select: { edition: { select: CHAMPS_EDITION } } });
  return r?.edition ? versEdition(r.edition) : EVENEMENT;
}

/** Édition en cours pour les pages publiques (en cache). Base indisponible : celle de site.ts, le temps d'un nouvel essai. */
export async function editionEnCours(): Promise<Edition> {
  "use cache";
  cacheTag(TAG_EDITION);
  try {
    const edition = await editionEnCoursDirecte();
    cacheLife("hours");
    return edition;
  } catch {
    cacheLife("minutes");
    return EVENEMENT;
  }
}

/** Édition d'après son code ; null si elle n'existe pas. */
export async function editionParCode(code: string): Promise<Edition | null> {
  const e = await prisma.edition.findUnique({ where: { code }, select: CHAMPS_EDITION });
  if (e) return versEdition(e);
  // Table vide (avant la première édition enregistrée) : celle de site.ts reste utilisable.
  return code === EVENEMENT.code && (await prisma.edition.count()) === 0 ? EVENEMENT : null;
}

/** Édition choisie dans un onglet (champ caché « evenement » du formulaire) ; à défaut, celle en cours. */
export async function editionDuFormulaire(formData: FormData): Promise<Edition> {
  return (await editionParCode(String(formData.get("evenement") ?? ""))) ?? (await editionEnCoursDirecte());
}

/** Éditions d'un onglet de l'administration, et celle choisie par « ?edition=FODR-6 » (à défaut, celle en cours). */
export async function choisirEdition(code: string): Promise<{ enCours: Edition; editions: Edition[]; forum: Edition }> {
  const [enCours, lignes] = await Promise.all([
    editionEnCoursDirecte(),
    prisma.edition.findMany({ orderBy: { debut: "desc" }, select: CHAMPS_EDITION }),
  ]);
  const editions = lignes.length ? lignes.map(versEdition) : [enCours];
  return { enCours, editions, forum: editions.find((e) => e.code === code) ?? enCours };
}

/** Codes des éditions enregistrées qui ne sont pas en cours. */
export async function codesHorsEdition(): Promise<string[]> {
  const [enCours, toutes] = await Promise.all([editionEnCoursDirecte(), prisma.edition.findMany({ select: { code: true } })]);
  return toutes.map((e) => e.code).filter((c) => c !== enCours.code);
}

/**
 * Formations montrées au public : celles de l'édition en cours et celles sans édition connue. Les
 * formations d'une autre édition (préparée ou passée) restent dans l'administration.
 */
export async function filtreFormationsPubliques() {
  return { OR: [{ evenement: null }, { evenement: { notIn: await codesHorsEdition() } }] };
}
