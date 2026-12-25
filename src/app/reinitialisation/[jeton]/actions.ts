"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { empreinteJeton } from "@/lib/auth/jetons";
import { hacherMotDePasse } from "@/lib/auth/motDePasse";
import { CHAMPS_NOUVEAU_MOT_DE_PASSE, confirmationIdentique } from "@/lib/auth/schemas";
import { prisma } from "@/lib/db";
import { jetonPlausible } from "@/lib/invitations";
import { journaliser } from "@/lib/journal";
import { adresseClient, autoriser } from "@/lib/limiteur";
import { z } from "zod";

export type EtatChangement = { erreurs?: Partial<Record<"motDePasse" | "confirmation" | "general", string>> };

const INVALIDE = "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.";
const schema = z.object(CHAMPS_NOUVEAU_MOT_DE_PASSE).refine(...confirmationIdentique);

export async function changerMotDePasse(jeton: string, _: EtatChangement, formData: FormData): Promise<EtatChangement> {
  if (!autoriser(`reinitialisation:${adresseClient(await headers())}`, 10, 15 * 60_000).ok) {
    return { erreurs: { general: "Trop de tentatives. Réessayez dans quelques minutes." } };
  }
  if (!jetonPlausible(jeton)) return { erreurs: { general: INVALIDE } };
  const r = schema.safeParse({ motDePasse: formData.get("motDePasse"), confirmation: formData.get("confirmation") });
  if (!r.success) {
    const erreurs: EtatChangement["erreurs"] = {};
    for (const p of r.error.issues) erreurs[p.path[0] as "motDePasse" | "confirmation"] ??= p.message;
    return { erreurs };
  }

  const hashMotDePasse = await hacherMotDePasse(r.data.motDePasse);
  const jetonHash = empreinteJeton(jeton);
  const maintenant = new Date();
  // Comme pour les invitations : le lien est « pris » par une mise à jour conditionnelle, atomique en base.
  const pris = await prisma.reinitialisation.updateMany({
    where: { jetonHash, utiliseLe: null, expireLe: { gt: maintenant }, admin: { actif: true } },
    data: { utiliseLe: maintenant },
  });
  if (pris.count !== 1) return { erreurs: { general: INVALIDE } };

  let email: string;
  let adminId: string;
  try {
    const lien = await prisma.reinitialisation.findUniqueOrThrow({
      where: { jetonHash },
      select: { adminId: true, admin: { select: { email: true } } },
    });
    adminId = lien.adminId;
    email = lien.admin.email;
    await prisma.$transaction([
      prisma.admin.update({ where: { id: adminId }, data: { hashMotDePasse } }),
      // Déconnecté partout, et les autres liens déjà envoyés ne marchent plus.
      prisma.session.deleteMany({ where: { adminId } }),
      prisma.reinitialisation.updateMany({ where: { adminId, utiliseLe: null }, data: { utiliseLe: maintenant } }),
    ]);
  } catch {
    // Base injoignable : le lien est rendu, il resservira.
    await prisma.reinitialisation.update({ where: { jetonHash }, data: { utiliseLe: null } }).catch(() => undefined);
    return { erreurs: { general: "Le changement a échoué. Réessayez dans un instant." } };
  }

  await journaliser(adminId, "MOT_DE_PASSE_CHANGE", email);
  redirect("/connexion?change=1");
}
