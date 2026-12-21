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
  | "CANDIDAT_SUPPRIME";

export async function journaliser(
  adminId: string | null,
  action: TypeAction,
  cible?: string,
  details?: Prisma.InputJsonValue,
): Promise<void> {
  await prisma.journalAction.create({ data: { adminId, action, cible, details } });
}
