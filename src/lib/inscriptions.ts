import "server-only";

import { Prisma } from "@/generated/prisma/client";

import type { DonneesInscription, ErreursInscription } from "./candidats";
import { formaterPeriode } from "./dates";
import { prisma } from "./db";
import { codesHorsEdition, filtreFormationsPubliques } from "./editions";
import { doublonsProbables, REFUS_PUBLIC, type InscritAComparer } from "./regles-inscriptions";

export type ResultatInscription =
  | {
      ok: true;
      candidatId: string;
      nouveau: boolean;
      formation: { titre: string; dateDebut: Date; dateFin: Date; lieu: string | null; evenement: string | null };
    }
  | { ok: false; erreurs: ErreursInscription };

/** Inscriptions qui occupent une place (une inscription refusée libère la sienne). */
const OCCUPE_UNE_PLACE = { statut: { not: "REFUSEE" as const } };

class Refus extends Error {
  constructor(readonly erreurs: ErreursInscription) {
    super("refus");
  }
}

/** Champ en cause dans une violation d'unicité (telephone, email…). */
function champUnique(e: unknown): string {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") return "";
  return JSON.stringify(e.meta ?? {}) + e.message;
}

/**
 * Inscrit une personne à une formation, statut « validée » (validation automatique).
 *
 * Règles :
 *  - un numéro de téléphone = un candidat (contrainte unique en base) ; on retrouve la
 *    fiche existante et on la met à jour (licence, département… changent d'une année à l'autre) ;
 *  - une seule formation par personne et par édition (ex. FODR-5) ;
 *  - places limitées si la formation a une capacité ;
 *  - depuis le formulaire public (`origine: "public"`), la formation doit être ouverte, le nom
 *    d'une fiche existante n'est pas modifié (connaître un numéro ne suffit pas pour renommer
 *    quelqu'un) et le refus pour doublon ne révèle ni la formation déjà choisie, ni que le
 *    contrôle se fait sur le numéro (voir REFUS_PUBLIC).
 */
export async function enregistrerInscription(
  d: DonneesInscription,
  options: { lienId?: string | null; origine: "admin" | "public" },
): Promise<ResultatInscription> {
  // Public : une formation d'une autre édition (préparée ou passée) n'est pas proposée.
  const horsEdition = options.origine === "public" ? await codesHorsEdition() : [];
  try {
    return await prisma.$transaction(
      async (tx) => {
        const formation = await tx.formation.findUnique({
          where: { id: d.formationId },
          select: {
            id: true,
            titre: true,
            dateDebut: true,
            dateFin: true,
            lieu: true,
            evenement: true,
            capacite: true,
            inscriptionsOuvertes: true,
          },
        });
        if (!formation) throw new Refus({ formationId: "Cette formation n'existe plus." });
        const publique = options.origine === "public";
        if (publique && (!formation.inscriptionsOuvertes || horsEdition.includes(formation.evenement ?? ""))) {
          throw new Refus({ formationId: "Les inscriptions à cette formation sont fermées." });
        }

        const existant = await tx.candidat.findUnique({
          where: { telephone: d.telephone },
          select: {
            id: true,
            email: true,
            inscriptions: { select: { formation: { select: { id: true, titre: true, evenement: true } } } },
          },
        });

        if (existant) {
          const deja =
            existant.inscriptions.find((i) => i.formation.id === formation.id) ??
            existant.inscriptions.find((i) => formation.evenement && i.formation.evenement === formation.evenement);
          if (deja) {
            if (publique) {
              throw new Refus(deja.formation.id === formation.id ? REFUS_PUBLIC.memeFormation : REFUS_PUBLIC.autreFormation);
            }
            const edition = formation.evenement ? ` pour le ${formation.evenement}` : "";
            throw new Refus({
              telephone: `Ce numéro est déjà inscrit à « ${deja.formation.titre} »${edition}. Une seule formation par personne.`,
            });
          }
        }

        if (formation.capacite != null) {
          const occupees = await tx.inscription.count({ where: { formationId: formation.id, ...OCCUPE_UNE_PLACE } });
          if (occupees >= formation.capacite) throw new Refus({ formationId: "Cette formation est complète." });
        }

        const etudes = { sexe: d.sexe, licence: d.licence, departement: d.departement };
        const identite = { prenom: d.prenom, nom: d.nom };
        const candidat = existant
          ? await tx.candidat.update({
              where: { id: existant.id },
              // Public : seules les études sont mises à jour ; l'e-mail seulement s'il manquait.
              data: publique
                ? { ...etudes, email: existant.email ?? d.email }
                : { ...identite, ...etudes, email: d.email ?? existant.email },
              select: { id: true },
            })
          : await tx.candidat.create({ data: { ...identite, ...etudes, telephone: d.telephone, email: d.email }, select: { id: true } });

        await tx.inscription.create({
          data: { candidatId: candidat.id, formationId: formation.id, statut: "VALIDEE", lienId: options.lienId ?? null },
        });

        const { titre, dateDebut, dateFin, lieu, evenement } = formation;
        return {
          ok: true as const,
          candidatId: candidat.id,
          nouveau: !existant,
          formation: { titre, dateDebut, dateFin, lieu, evenement },
        };
      },
      { maxWait: 15_000, timeout: 30_000 },
    );
  } catch (e) {
    if (e instanceof Refus) return { ok: false, erreurs: e.erreurs };
    const champ = champUnique(e);
    if (champ && options.origine === "public") {
      const refus = champ.includes("email")
        ? REFUS_PUBLIC.aVerifier
        : champ.includes("telephone")
          ? REFUS_PUBLIC.autreFormation
          : REFUS_PUBLIC.memeFormation;
      return { ok: false, erreurs: refus };
    }
    if (champ.includes("email")) {
      return { ok: false, erreurs: { email: "Cette adresse e-mail est déjà utilisée avec un autre numéro." } };
    }
    if (champ.includes("telephone")) {
      return { ok: false, erreurs: { telephone: "Ce numéro vient d'être inscrit. Une seule formation par personne." } };
    }
    if (champ) {
      return { ok: false, erreurs: { telephone: "Cette personne est déjà inscrite à cette formation." } };
    }
    throw e;
  }
}

/** Inscrits d'une édition qui ont le même nom sous plusieurs fiches (inscriptions refusées exclues). */
export async function doublonsEdition(evenement: string): Promise<InscritAComparer[][]> {
  const inscriptions = await prisma.inscription.findMany({
    where: { formation: { evenement }, ...OCCUPE_UNE_PLACE },
    orderBy: { createdAt: "asc" },
    select: {
      candidatId: true,
      candidat: { select: { prenom: true, nom: true, telephone: true } },
      formation: { select: { titre: true } },
    },
  });
  return doublonsProbables(
    inscriptions.map((i) => ({ candidatId: i.candidatId, ...i.candidat, formation: i.formation.titre })),
  );
}

export type FormationAuChoix = {
  id: string;
  titre: string;
  periode: string;
  evenement: string | null;
  placesRestantes: number | null;
};

/**
 * Formations proposées dans un formulaire, avec les places restantes.
 * Public : seulement celles de l'édition en cours ouvertes aux inscriptions. Admin : toutes, les plus récentes d'abord.
 */
export async function formationsAuChoix(ouvertesSeulement: boolean): Promise<FormationAuChoix[]> {
  const [formations, occupees] = await Promise.all([
    prisma.formation.findMany({
      where: ouvertesSeulement ? { inscriptionsOuvertes: true, ...(await filtreFormationsPubliques()) } : {},
      orderBy: [{ dateDebut: "desc" }, { titre: "asc" }],
      select: { id: true, titre: true, dateDebut: true, dateFin: true, evenement: true, capacite: true },
    }),
    prisma.inscription.groupBy({ by: ["formationId"], where: OCCUPE_UNE_PLACE, _count: true }),
  ]);
  const parFormation = new Map(occupees.map((o) => [o.formationId, o._count]));
  return formations.map((f) => ({
    id: f.id,
    titre: f.titre,
    periode: formaterPeriode(f.dateDebut, f.dateFin),
    evenement: f.evenement,
    placesRestantes: f.capacite == null ? null : Math.max(0, f.capacite - (parFormation.get(f.id) ?? 0)),
  }));
}
