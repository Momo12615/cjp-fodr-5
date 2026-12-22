import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./db";

/** Actions tracées dans le journal. */
export type TypeAction =
  | "CONNEXION"
  | "CONNEXION_ECHEC"
  | "DECONNEXION"
  | "FORMATION_CREEE"
  | "FORMATION_MODIFIEE"
  | "FORMATION_INSCRIPTIONS_OUVERTES"
  | "FORMATION_INSCRIPTIONS_FERMEES"
  | "FORMATION_SUPPRIMEE"
  | "CANDIDAT_MODIFIE"
  | "CANDIDAT_SUPPRIME"
  | "CANDIDAT_INSCRIT"
  | "LIEN_CREE"
  | "LIEN_ACTIVE"
  | "LIEN_DESACTIVE"
  | "LIEN_SUPPRIME"
  | "MODELE_CERTIFICAT_CHOISI"
  | "TELECHARGEMENTS_OUVERTS"
  | "TELECHARGEMENTS_FERMES"
  | "CERTIFICATS_DELIVRES"
  | "PARTENAIRE_AJOUTE"
  | "PARTENAIRE_MODIFIE"
  | "PARTENAIRE_SUPPRIME"
  | "PARTENAIRE_AFFICHE"
  | "PARTENAIRE_MASQUE"
  | "FLASHER_LIEN_CREE"
  | "FLASHER_LIEN_ACTIVE"
  | "FLASHER_LIEN_DESACTIVE"
  | "FLASHER_LIEN_SUPPRIME"
  | "INVITATION_ENVOYEE"
  | "INVITATION_RENVOYEE"
  | "INVITATION_ANNULEE"
  | "INVITATION_ACCEPTEE"
  | "COMPTE_ACTIVE"
  | "COMPTE_DESACTIVE"
  | "COMPTE_ROLE_MODIFIE"
  | "COMITE_MEMBRE_AJOUTE"
  | "COMITE_MEMBRE_MODIFIE"
  | "COMITE_MEMBRE_SUPPRIME"
  | "COMITE_MEMBRE_AFFICHE"
  | "COMITE_MEMBRE_MASQUE"
  | "FORMATEUR_AJOUTE"
  | "FORMATEUR_MODIFIE"
  | "FORMATEUR_SUPPRIME"
  | "FORMATEUR_AFFICHE"
  | "FORMATEUR_MASQUE";

export async function journaliser(
  adminId: string | null,
  action: TypeAction,
  cible?: string | null,
  details?: Prisma.InputJsonValue,
): Promise<void> {
  await prisma.journalAction.create({ data: { adminId, action, cible: cible ?? undefined, details } });
}
