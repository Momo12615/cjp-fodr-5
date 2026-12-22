"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { exigerSuperAdmin } from "@/lib/auth/dal";
import { nouveauJeton } from "@/lib/auth/jetons";
import { envoyerCourriel, ErreurCourriel } from "@/lib/courriel";
import { prisma } from "@/lib/db";
import {
  DUREE_INVITATION_MS,
  estRoleAdmin,
  htmlInvitation,
  sujetInvitation,
  texteInvitation,
  type RoleAdmin,
} from "@/lib/invitations";
import { journaliser } from "@/lib/journal";
import { autoriser } from "@/lib/limiteur";
import { origineSite } from "@/lib/origine";

/** Résultat d'un envoi : le lien est rendu une seule fois, pour le copier si l'e-mail n'est pas parti. */
export type ResultatEnvoi = { email: string; lien: string; envoye: boolean; erreurEnvoi?: string };
export type EtatInvitation = {
  erreurs?: Partial<Record<"nom" | "email" | "role" | "general", string>>;
  saisie?: { nom: string; email: string; role: string };
  resultat?: ResultatEnvoi;
};

const ENVOIS_MAX_PAR_HEURE = 20;

function rafraichir() {
  revalidatePath("/admin/utilisateurs");
}

/** Envoie l'e-mail d'invitation ; ne lève jamais : un échec est rendu à l'interface. */
async function envoyer(i: { email: string; nom: string; role: RoleAdmin }, jeton: string, invitant: string): Promise<ResultatEnvoi> {
  const lien = `${await origineSite()}/invitation/${jeton}`;
  const contenu = { nom: i.nom, invitant, role: i.role, lien };
  try {
    await envoyerCourriel({
      a: i.email,
      sujet: sujetInvitation(),
      texte: texteInvitation({ ...contenu, cidLogo: null }),
      html: (cidLogo) => htmlInvitation({ ...contenu, cidLogo }),
    });
    return { email: i.email, lien, envoye: true };
  } catch (e) {
    const erreurEnvoi = e instanceof ErreurCourriel ? e.message : "L'e-mail n'a pas pu être envoyé.";
    return { email: i.email, lien, envoye: false, erreurEnvoi };
  }
}

function limiteEnvois(adminId: string): string | null {
  const r = autoriser(`invitations:${adminId}`, ENVOIS_MAX_PAR_HEURE, 60 * 60 * 1000);
  return r.ok ? null : `Trop d'invitations envoyées. Réessayez dans ${Math.ceil(r.reessayerDans / 60)} min.`;
}

const schemaInvitation = z.object({
  nom: z.string().trim().min(2, "Le nom est obligatoire.").max(80, "80 caractères au plus."),
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide.")).pipe(z.string().max(160)),
  role: z.string().refine(estRoleAdmin, "Rôle inconnu."),
});

export async function inviter(_: EtatInvitation, formData: FormData): Promise<EtatInvitation> {
  const admin = await exigerSuperAdmin();
  const saisie = {
    nom: String(formData.get("nom") ?? ""),
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? "ADMIN"),
  };
  const r = schemaInvitation.safeParse(saisie);
  if (!r.success) {
    const erreurs: EtatInvitation["erreurs"] = {};
    for (const p of r.error.issues) {
      const champ = p.path[0] as "nom" | "email" | "role";
      erreurs[champ] ??= p.message;
    }
    return { erreurs, saisie };
  }
  const { nom, email } = r.data;
  const role = r.data.role as RoleAdmin;

  if (await prisma.admin.findUnique({ where: { email }, select: { id: true } })) {
    return { erreurs: { email: "Cette adresse a déjà un compte." }, saisie };
  }
  const enAttente = await prisma.invitation.findFirst({
    where: { email, accepteeLe: null, annuleeLe: null, expireLe: { gt: new Date() } },
    select: { id: true },
  });
  if (enAttente) return { erreurs: { email: "Une invitation est déjà en attente pour cette adresse : utilisez « Renvoyer »." }, saisie };

  const limite = limiteEnvois(admin.id);
  if (limite) return { erreurs: { general: limite }, saisie };

  const { jeton, hash } = nouveauJeton();
  const invitation = await prisma.invitation.create({
    data: { email, nom, role, jetonHash: hash, expireLe: new Date(Date.now() + DUREE_INVITATION_MS), inviteParId: admin.id },
    select: { id: true },
  });
  const resultat = await envoyer({ email, nom, role }, jeton, admin.nom);
  await journaliser(admin.id, "INVITATION_ENVOYEE", invitation.id, { email, role, envoye: resultat.envoye });
  rafraichir();
  return { resultat };
}

/** Nouveau lien (l'ancien ne marche plus), délai remis à zéro, e-mail renvoyé. */
export async function renvoyerInvitation(id: string): Promise<{ resultat?: ResultatEnvoi; erreur?: string }> {
  const admin = await exigerSuperAdmin();
  const i = await prisma.invitation.findUnique({ where: { id } });
  if (!i || i.accepteeLe || i.annuleeLe) return { erreur: "Cette invitation n'est plus valable." };
  if (await prisma.admin.findUnique({ where: { email: i.email }, select: { id: true } })) {
    return { erreur: "Cette adresse a déjà un compte." };
  }
  const limite = limiteEnvois(admin.id);
  if (limite) return { erreur: limite };

  const { jeton, hash } = nouveauJeton();
  await prisma.invitation.update({
    where: { id },
    data: {
      jetonHash: hash,
      expireLe: new Date(Date.now() + DUREE_INVITATION_MS),
      envois: { increment: 1 },
      dernierEnvoi: new Date(),
    },
  });
  const resultat = await envoyer({ email: i.email, nom: i.nom, role: i.role }, jeton, admin.nom);
  await journaliser(admin.id, "INVITATION_RENVOYEE", id, { email: i.email, envoye: resultat.envoye });
  rafraichir();
  return { resultat };
}

export async function annulerInvitation(id: string): Promise<void> {
  const admin = await exigerSuperAdmin();
  const i = await prisma.invitation.updateMany({
    where: { id, accepteeLe: null, annuleeLe: null },
    data: { annuleeLe: new Date() },
  });
  if (i.count) await journaliser(admin.id, "INVITATION_ANNULEE", id);
  rafraichir();
}

/** Il doit toujours rester au moins un super-admin actif (sinon plus personne ne gère les comptes). */
async function autreSuperAdminActif(id: string): Promise<boolean> {
  return (await prisma.admin.count({ where: { role: "SUPER_ADMIN", actif: true, id: { not: id } } })) > 0;
}

export async function basculerCompte(id: string, actif: boolean): Promise<{ erreur?: string }> {
  const admin = await exigerSuperAdmin();
  if (id === admin.id) return { erreur: "Vous ne pouvez pas désactiver votre propre compte." };
  const cible = await prisma.admin.findUnique({ where: { id }, select: { role: true, email: true } });
  if (!cible) return { erreur: "Ce compte n'existe plus." };
  if (!actif && cible.role === "SUPER_ADMIN" && !(await autreSuperAdminActif(id))) {
    return { erreur: "Il doit rester au moins un super-admin actif." };
  }
  await prisma.$transaction([
    prisma.admin.update({ where: { id }, data: { actif } }),
    // Désactivé : déconnecté tout de suite, sur tous ses appareils.
    ...(actif ? [] : [prisma.session.deleteMany({ where: { adminId: id } })]),
  ]);
  await journaliser(admin.id, actif ? "COMPTE_ACTIVE" : "COMPTE_DESACTIVE", id, { email: cible.email });
  rafraichir();
  return {};
}

export async function changerRole(id: string, role: string): Promise<{ erreur?: string }> {
  const admin = await exigerSuperAdmin();
  if (!estRoleAdmin(role)) return { erreur: "Rôle inconnu." };
  if (id === admin.id) return { erreur: "Vous ne pouvez pas changer votre propre rôle." };
  const cible = await prisma.admin.findUnique({ where: { id }, select: { role: true, email: true, actif: true } });
  if (!cible) return { erreur: "Ce compte n'existe plus." };
  if (cible.role === role) return {};
  if (cible.role === "SUPER_ADMIN" && cible.actif && !(await autreSuperAdminActif(id))) {
    return { erreur: "Il doit rester au moins un super-admin actif." };
  }
  await prisma.admin.update({ where: { id }, data: { role } });
  await journaliser(admin.id, "COMPTE_ROLE_MODIFIE", id, { email: cible.email, role });
  rafraichir();
  return {};
}
