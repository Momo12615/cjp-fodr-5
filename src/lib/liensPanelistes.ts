import "server-only";

import { prisma } from "./db";
import { editionParCode } from "./editions";
import { codeLienValide, etatLien } from "./liens";
import type { Edition } from "./regles-editions";

/**
 * Lien utilisable maintenant : actif, non expiré, panel toujours au programme, édition pas encore
 * terminée (elle peut être en préparation : ses panélistes s'inscrivent avant qu'elle soit affichée).
 */
export async function trouverLienPaneliste(code: string, maintenant: number): Promise<{ id: string; panel: string | null; forum: Edition } | null> {
  if (!codeLienValide(code)) return null;
  const l = await prisma.lienPaneliste.findUnique({
    where: { code },
    select: { id: true, panel: true, evenement: true, actif: true, expireLe: true },
  });
  if (!l || etatLien(l, maintenant) !== "actif") return null;
  const forum = await editionParCode(l.evenement);
  if (!forum || forum.fin < new Date(maintenant).toISOString().slice(0, 10)) return null;
  if (l.panel && !forum.panels.includes(l.panel)) return null;
  return { id: l.id, panel: l.panel, forum };
}
