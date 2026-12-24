import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { nomComplet } from "./candidats";
import { genererCode } from "./codes";
import { prisma } from "./db";
import { normaliserNom } from "./recherche";
import { filtreEligible } from "./regles-delivrance";

/** Au plus autant de certificats par passe (une formation dépasse rarement quelques centaines d'inscrits). */
const PAR_PASSE = 500;
/** Nouveaux essais si un code tiré au sort existait déjà (rarissime : 31⁶ ≈ 887 millions de codes par an). */
const PASSES_MAX = 4;

/**
 * Délivre un certificat à chaque inscription éligible (voir filtreEligible) répondant à `ou`.
 * Le nom imprimé (« Prénom Nom ») et la formation (titre, dates, édition) sont figés maintenant ; le code est tiré au sort, unique.
 * Sans transaction interactive (Neon) : createMany + skipDuplicates. L'unicité d'inscriptionId
 * empêche tout doublon si deux admins cliquent en même temps ; un code déjà pris fait sauter
 * la ligne, reprise à la passe suivante. Renvoie le nombre de certificats créés.
 */
export async function delivrerCertificats(ou: Prisma.InscriptionWhereInput): Promise<number> {
  let crees = 0;
  for (let passe = 0; passe < PASSES_MAX; passe++) {
    const eligibles = await prisma.inscription.findMany({
      where: { AND: [ou, filtreEligible] },
      select: {
        id: true,
        candidat: { select: { prenom: true, nom: true } },
        formation: { select: { titre: true, dateDebut: true, dateFin: true, evenement: true } },
      },
      orderBy: { createdAt: "asc" },
      take: PAR_PASSE,
    });
    if (eligibles.length === 0) break;

    const annee = new Date().getUTCFullYear();
    const codes = new Set<string>();
    while (codes.size < eligibles.length) codes.add(genererCode(annee));
    const pris = new Set(
      (await prisma.certificat.findMany({ where: { code: { in: [...codes] } }, select: { code: true } })).map((c) => c.code),
    );
    const libres = [...codes].filter((c) => !pris.has(c));

    const donnees = eligibles.slice(0, libres.length).map((i, n) => {
      const nom = nomComplet(i.candidat.prenom, i.candidat.nom);
      const { titre, dateDebut, dateFin, evenement } = i.formation;
      return {
        code: libres[n],
        inscriptionId: i.id,
        nomAffiche: nom,
        nomNormalise: normaliserNom(nom),
        formationTitre: titre,
        dateDebut,
        dateFin,
        evenement,
      };
    });
    const { count } = await prisma.certificat.createMany({ data: donnees, skipDuplicates: true });
    crees += count;
    if (count === eligibles.length && eligibles.length < PAR_PASSE) break;
  }
  return crees;
}
