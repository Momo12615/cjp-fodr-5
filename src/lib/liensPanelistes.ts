import "server-only";

import { prisma } from "./db";
import { codeLienValide, etatLien } from "./liens";
import { EVENEMENT } from "./site";

/** Lien utilisable maintenant : actif, non expiré, de l'édition en cours, panel toujours au programme. Sinon null. */
export async function trouverLienPaneliste(code: string, maintenant: number): Promise<{ id: string; panel: string | null } | null> {
  if (!codeLienValide(code)) return null;
  const l = await prisma.lienPaneliste.findUnique({
    where: { code },
    select: { id: true, panel: true, evenement: true, actif: true, expireLe: true },
  });
  if (!l || l.evenement !== EVENEMENT.code || etatLien(l, maintenant) !== "actif") return null;
  if (l.panel && !EVENEMENT.panels.includes(l.panel)) return null;
  return { id: l.id, panel: l.panel };
}
