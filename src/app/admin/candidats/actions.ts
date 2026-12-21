"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/auth/dal";
import { lireSaisieCandidat, nomComplet, validerCandidat, type ErreursCandidat, type SaisieCandidat } from "@/lib/candidats";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";
import { normaliserNom } from "@/lib/recherche";

export type EtatFormulaireCandidat = {
  erreurs?: ErreursCandidat;
  saisie?: SaisieCandidat;
  succes?: string;
};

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
  const d = v.donnees;

  const nom = nomComplet(d.prenom, d.nom);
  let certificatsMaj = 0;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.candidat.update({
        where: { id },
        data: { prenom: d.prenom, nom: d.nom, email: d.email, telephone: d.telephone },
      });
      if (d.majCertificats) {
        const r = await tx.certificat.updateMany({
          where: { revoque: false, inscription: { candidatId: id }, NOT: { nomAffiche: nom } },
          data: { nomAffiche: nom, nomNormalise: normaliserNom(nom) },
        });
        certificatsMaj = r.count;
      }
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { erreurs: { email: "Cette adresse est déjà utilisée par un autre candidat." }, saisie };
    }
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
