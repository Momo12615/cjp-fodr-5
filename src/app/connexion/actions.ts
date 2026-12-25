"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { obtenirEmpreinteFactice, verifierMotDePasse } from "@/lib/auth/motDePasse";
import { ouvrirSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";

export type EtatConnexion = { erreur?: string; email?: string };

const ECHECS_MAX = 5;
const FENETRE_MS = 15 * 60 * 1000;
const MESSAGE_GENERIQUE = "Identifiants incorrects.";

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  motDePasse: z.string().min(1).max(200),
  suite: z.string().optional(),
});

/** N'accepte qu'un retour vers l'administration (pas de redirection vers un autre site). */
function destination(suite?: string): string {
  return suite && /^\/admin(\/[\w\-/]*)?$/.test(suite) ? suite : "/admin";
}

export async function seConnecter(_: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const r = schema.safeParse({
    email: formData.get("email"),
    motDePasse: formData.get("motDePasse"),
    suite: formData.get("suite") ?? undefined,
  });
  const emailSaisi = String(formData.get("email") ?? "");
  if (!r.success) return { erreur: MESSAGE_GENERIQUE, email: emailSaisi };
  const { email, motDePasse, suite } = r.data;

  // Limitation : 5 échecs en 15 minutes pour une même adresse. Un mot de passe changé entre-temps
  // par le lien reçu par e-mail remet le compteur à zéro.
  const depuis = new Date(Date.now() - FENETRE_MS);
  const change = await prisma.journalAction.findFirst({
    where: { action: "MOT_DE_PASSE_CHANGE", cible: email, createdAt: { gte: depuis } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const echecs = await prisma.journalAction.count({
    where: { action: "CONNEXION_ECHEC", cible: email, createdAt: { gte: change?.createdAt ?? depuis } },
  });
  if (echecs >= ECHECS_MAX) {
    return { erreur: "Trop de tentatives. Réessayez dans 15 minutes.", email };
  }

  const admin = await prisma.admin.findUnique({ where: { email } });
  // Vérification même si le compte n'existe pas : même temps de réponse dans les deux cas
  const valide = await verifierMotDePasse(motDePasse, admin?.hashMotDePasse ?? (await obtenirEmpreinteFactice()));

  if (!admin || !valide || !admin.actif) {
    await journaliser(admin?.id ?? null, "CONNEXION_ECHEC", email);
    return { erreur: MESSAGE_GENERIQUE, email };
  }

  await ouvrirSession(admin.id);
  await prisma.admin.update({ where: { id: admin.id }, data: { derniereConnexion: new Date() } });
  await journaliser(admin.id, "CONNEXION");
  redirect(destination(suite));
}
