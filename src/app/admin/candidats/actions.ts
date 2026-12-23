"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { TAG_FORMATIONS } from "@/lib/accueil";
import { exigerAdmin } from "@/lib/auth/dal";
import { confirmationValide } from "@/lib/confirmation";
import {
  lireSaisieCandidat,
  lireSaisieInscription,
  nomComplet,
  validerCandidat,
  validerInscription,
  type ErreursCandidat,
  type ErreursInscription,
  type SaisieCandidat,
  type SaisieInscription,
} from "@/lib/candidats";
import { prisma } from "@/lib/db";
import { enregistrerInscription } from "@/lib/inscriptions";
import { journaliser } from "@/lib/journal";
import { genererCodeLien } from "@/lib/liens";
import { normaliserNom } from "@/lib/recherche";

export type EtatFormulaireCandidat = { erreurs?: ErreursCandidat; saisie?: SaisieCandidat };
export type EtatInscriptionAdmin = { erreurs?: ErreursInscription; saisie?: SaisieInscription };
export type EtatLien = { erreur?: string };

function doublon(e: unknown): string | null {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") return null;
  return JSON.stringify(e.meta ?? {}) + e.message;
}

/**
 * Enregistre la fiche. Si demandé, le nouveau nom est reporté sur ses certificats
 * (non révoqués) : le PDF étant produit à la demande, il porte aussitôt le nouveau nom.
 */
export async function modifierCandidat(
  id: string,
  _: EtatFormulaireCandidat,
  formData: FormData,
): Promise<EtatFormulaireCandidat> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieCandidat(formData);
  const v = validerCandidat(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie };
  const { majCertificats, ...fiche } = v.donnees;

  const nom = nomComplet(fiche.prenom, fiche.nom);
  let certificatsMaj = 0;
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.candidat.update({ where: { id }, data: fiche });
        if (majCertificats) {
          const r = await tx.certificat.updateMany({
            where: { revoque: false, inscription: { candidatId: id }, NOT: { nomAffiche: nom } },
            data: { nomAffiche: nom, nomNormalise: normaliserNom(nom) },
          });
          certificatsMaj = r.count;
        }
      },
      { maxWait: 15_000, timeout: 30_000 },
    );
  } catch (e) {
    const champ = doublon(e);
    if (champ?.includes("telephone")) return { erreurs: { telephone: "Ce numéro appartient déjà à un autre candidat." }, saisie };
    if (champ?.includes("email")) return { erreurs: { email: "Cette adresse appartient déjà à un autre candidat." }, saisie };
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return { erreurs: { general: "Ce candidat n'existe plus." }, saisie };
    }
    throw e;
  }

  await journaliser(admin.id, "CANDIDAT_MODIFIE", id, { nom, certificatsMaj });
  revalidatePath("/admin", "layout");
  // Ferme la fenêtre ; la fiche affiche le message (et le nombre de certificats mis à jour).
  redirect(`/admin/candidats/${id}?enregistre=1&certificats=${certificatsMaj}`);
}

/** Inscription saisie par un administrateur (toutes les formations, même fermées au public). */
export async function inscrireCandidat(_: EtatInscriptionAdmin, formData: FormData): Promise<EtatInscriptionAdmin> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieInscription(formData);
  const v = validerInscription(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie };

  const r = await enregistrerInscription(v.donnees, { origine: "admin" });
  if (!r.ok) return { erreurs: r.erreurs, saisie };

  await journaliser(admin.id, "CANDIDAT_INSCRIT", r.candidatId, {
    nom: nomComplet(v.donnees.prenom, v.donnees.nom),
    formation: r.formation.titre,
  });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS);
  redirect(`/admin/candidats/${r.candidatId}?inscrit=1`);
}

/** Suppression possible seulement si le candidat n'a aucun certificat (ils restent vérifiables). */
export async function supprimerCandidat(id: string): Promise<{ erreur: string } | void> {
  const admin = await exigerAdmin();
  const c = await prisma.candidat.findUnique({
    where: { id },
    select: { prenom: true, nom: true, _count: { select: { inscriptions: { where: { certificat: { isNot: null } } } } } },
  });
  if (!c) redirect("/admin/candidats");
  if (c._count.inscriptions > 0) return { erreur: "Ce candidat a des certificats : il ne peut pas être supprimé." };

  await prisma.candidat.delete({ where: { id } });
  await journaliser(admin.id, "CANDIDAT_SUPPRIME", id, { nom: nomComplet(c.prenom, c.nom) });
  revalidatePath("/admin", "layout");
  redirect("/admin/candidats?supprime=1");
}

/* ---------- Liens d'inscription ---------- */

export async function creerLien(_: EtatLien, formData: FormData): Promise<EtatLien> {
  const admin = await exigerAdmin();
  const libelle = String(formData.get("libelle") ?? "").trim().slice(0, 80);
  const formationId = String(formData.get("formationId") ?? "").trim() || null;
  const expiration = String(formData.get("expireLe") ?? "").trim();

  if (libelle.length < 2) return { erreur: "Donnez un nom au lien (ex. « Groupe WhatsApp L3 Informatique »)." };
  let expireLe: Date | null = null;
  if (expiration) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiration)) return { erreur: "Date d'expiration invalide." };
    // Valable jusqu'à la fin de la journée choisie (heure de Guinée = UTC)
    expireLe = new Date(`${expiration}T23:59:59Z`);
    if (Number.isNaN(expireLe.getTime())) return { erreur: "Date d'expiration invalide." };
  }
  if (formationId && !(await prisma.formation.findUnique({ where: { id: formationId }, select: { id: true } }))) {
    return { erreur: "Cette formation n'existe plus." };
  }

  for (let essai = 0; ; essai++) {
    try {
      await prisma.lienInscription.create({
        data: { code: genererCodeLien(), libelle, formationId, expireLe, creeParId: admin.id },
      });
      break;
    } catch (e) {
      if (!doublon(e) || essai >= 4) throw e; // code déjà pris (très improbable) : on en tire un autre
    }
  }
  await journaliser(admin.id, "LIEN_CREE", null, { titre: libelle });
  revalidatePath("/admin/candidats");
  redirect("/admin/candidats?liens=1&lienCree=1");
}

export async function basculerLien(id: string, actif: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienInscription.update({ where: { id }, data: { actif }, select: { libelle: true } });
  await journaliser(admin.id, actif ? "LIEN_ACTIVE" : "LIEN_DESACTIVE", id, { titre: l.libelle });
  revalidatePath("/admin/candidats");
}

/** Supprimer un lien : les inscriptions arrivées par lui restent (sans provenance). */
export async function supprimerLien(id: string): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienInscription.delete({ where: { id }, select: { libelle: true } });
  await journaliser(admin.id, "LIEN_SUPPRIME", id, { titre: l.libelle });
  revalidatePath("/admin/candidats");
}

/**
 * Suppression forcée (tout admin, en retapant le nom ; journalisée) : le candidat, ses inscriptions et ses certificats.
 * Les QR codes de ses PDF déjà téléchargés mèneront à « certificat introuvable ».
 * Il faut retaper son nom. Sans transaction interactive : un lot de deux suppressions.
 */
export async function supprimerCandidatForce(id: string, confirmation: string): Promise<{ erreur: string } | void> {
  const admin = await exigerAdmin();
  const c = await prisma.candidat.findUnique({ where: { id }, select: { prenom: true, nom: true } });
  if (!c) redirect("/admin/candidats");
  const nom = nomComplet(c.prenom, c.nom);
  if (!confirmationValide(confirmation, nom)) return { erreur: "Le nom saisi ne correspond pas : rien n'a été supprimé." };

  const [certificats] = await prisma.$transaction([
    prisma.certificat.deleteMany({ where: { inscription: { candidatId: id } } }),
    prisma.candidat.delete({ where: { id } }), // inscriptions supprimées en cascade
  ]);
  await journaliser(admin.id, "CANDIDAT_SUPPRIME_FORCE", id, { nom, certificats: certificats.count });
  updateTag(TAG_FORMATIONS);
  revalidatePath("/admin", "layout");
  redirect("/admin/candidats?supprime=1");
}
