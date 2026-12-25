"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/auth/dal";
import { confirmationValide } from "@/lib/confirmation";
import { prisma } from "@/lib/db";
import {
  creerSlug,
  lireSaisieFormation,
  validerFormation,
  versDate,
  type DonneesFormation,
  type ErreursFormation,
  type SaisieFormation,
} from "@/lib/formations";
import { journaliser } from "@/lib/journal";
import { TAG_FORMATIONS } from "@/lib/accueil";

export type EtatFormulaireFormation = {
  erreurs?: ErreursFormation;
  saisie?: SaisieFormation;
  /** Formateurs cochés, renvoyés avec la saisie si elle est refusée. */
  formateurs?: string[];
  succes?: string;
};

/** Slug unique : « titre », puis « titre-2 », « titre-3 »… */
async function slugDisponible(titre: string, saufId?: string): Promise<string> {
  const base = creerSlug(titre);
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const existant = await prisma.formation.findUnique({ where: { slug }, select: { id: true } });
    if (!existant || existant.id === saufId) return slug;
  }
}

function enDonneesPrisma(d: DonneesFormation) {
  return {
    titre: d.titre,
    description: d.description,
    dateDebut: versDate(d.dateDebut),
    dateFin: versDate(d.dateFin),
    evenement: d.evenement,
    lieu: d.lieu,
    capacite: d.capacite,
    inscriptionsOuvertes: d.inscriptionsOuvertes,
  };
}

/** Formateurs cochés dans le formulaire : seulement des identifiants qui existent. */
async function lireFormateurs(formData: FormData): Promise<string[]> {
  const ids = [...new Set(formData.getAll("formateurs").map(String).filter(Boolean))].slice(0, 50);
  if (ids.length === 0) return [];
  const existants = await prisma.formateur.findMany({ where: { id: { in: ids } }, select: { id: true } });
  return existants.map((f) => f.id);
}

function estDoublonTitre(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

const TITRE_PRIS: ErreursFormation = { titre: "Une formation porte déjà ce titre avec la même date de début." };

export async function creerFormation(_: EtatFormulaireFormation, formData: FormData): Promise<EtatFormulaireFormation> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieFormation(formData);
  const formateurs = await lireFormateurs(formData);
  const v = validerFormation(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie, formateurs };

  let id: string;
  try {
    const f = await prisma.formation.create({
      data: {
        ...enDonneesPrisma(v.donnees),
        slug: await slugDisponible(v.donnees.titre),
        formateurs: { connect: formateurs.map((fid) => ({ id: fid })) },
      },
      select: { id: true },
    });
    id = f.id;
  } catch (e) {
    if (estDoublonTitre(e)) return { erreurs: TITRE_PRIS, saisie, formateurs };
    throw e;
  }

  await journaliser(admin.id, "FORMATION_CREEE", id, { titre: v.donnees.titre });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS); // accueil public : formations à venir, bouton « S'inscrire »
  redirect("/admin/formations?cree=1");
}

export async function modifierFormation(
  id: string,
  _: EtatFormulaireFormation,
  formData: FormData,
): Promise<EtatFormulaireFormation> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieFormation(formData);
  const formateurs = await lireFormateurs(formData);
  const v = validerFormation(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie, formateurs };

  // Les certificats délivrés gardent la formation telle qu'imprimée, sauf si la case est cochée.
  const majCertificats = formData.get("majCertificats") === "on";
  const d = enDonneesPrisma(v.donnees);
  let certificatsMaj = 0;
  try {
    const slug = await slugDisponible(d.titre, id);
    const [, certificats] = await prisma.$transaction([
      prisma.formation.update({
        where: { id },
        data: { ...d, slug, formateurs: { set: formateurs.map((fid) => ({ id: fid })) } },
      }),
      ...(majCertificats
        ? [
            prisma.certificat.updateMany({
              where: { inscription: { formationId: id } },
              data: { formationTitre: d.titre, dateDebut: d.dateDebut, dateFin: d.dateFin, evenement: d.evenement },
            }),
          ]
        : []),
    ]);
    certificatsMaj = certificats?.count ?? 0;
  } catch (e) {
    if (estDoublonTitre(e)) return { erreurs: TITRE_PRIS, saisie, formateurs };
    throw e;
  }

  await journaliser(admin.id, "FORMATION_MODIFIEE", id, { titre: v.donnees.titre, certificatsMaj });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS); // accueil public : formations à venir, bouton « S'inscrire »
  redirect("/admin/formations?modifiee=1"); // ferme la fenêtre de modification
}

export async function basculerInscriptions(id: string, ouvrir: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const f = await prisma.formation.update({ where: { id }, data: { inscriptionsOuvertes: ouvrir }, select: { titre: true } });
  await journaliser(admin.id, ouvrir ? "FORMATION_INSCRIPTIONS_OUVERTES" : "FORMATION_INSCRIPTIONS_FERMEES", id, {
    titre: f.titre,
  });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS); // accueil public : formations à venir, bouton « S'inscrire »
}

export async function supprimerFormation(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const f = await prisma.formation.findUnique({
    where: { id },
    select: { titre: true, _count: { select: { inscriptions: true } } },
  });
  if (!f) redirect("/admin/formations");
  // Une formation avec des inscrits (et donc peut-être des certificats) ne se supprime pas.
  if (f._count.inscriptions > 0) {
    return { erreur: "Impossible de supprimer une formation qui a des inscrits. Fermez plutôt les inscriptions." };
  }
  await prisma.formation.delete({ where: { id } });
  await journaliser(admin.id, "FORMATION_SUPPRIMEE", id, { titre: f.titre });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS); // accueil public : formations à venir, bouton « S'inscrire »
  redirect("/admin/formations?supprimee=1");
}

/**
 * Suppression forcée (super-admin seulement, en retapant le nom ; journalisée) : la formation, toutes ses inscriptions et tous ses
 * certificats (les candidats restent). Il faut retaper son intitulé. Un seul lot, sans
 * transaction interactive.
 */
export async function supprimerFormationForce(id: string, confirmation: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  if (admin.role !== "SUPER_ADMIN") return { erreur: "Seul un super-admin peut supprimer une formation qui a des inscrits." };
  const f = await prisma.formation.findUnique({ where: { id }, select: { titre: true } });
  if (!f) redirect("/admin/formations");
  if (!confirmationValide(confirmation, f.titre)) return { erreur: "L'intitulé saisi ne correspond pas : rien n'a été supprimé." };

  const [certificats, inscriptions] = await prisma.$transaction([
    prisma.certificat.deleteMany({ where: { inscription: { formationId: id } } }),
    prisma.inscription.deleteMany({ where: { formationId: id } }),
    prisma.formation.delete({ where: { id } }), // liens d'inscription supprimés en cascade
  ]);
  await journaliser(admin.id, "FORMATION_SUPPRIMEE_FORCE", id, {
    titre: f.titre,
    inscriptions: inscriptions.count,
    certificats: certificats.count,
  });
  revalidatePath("/admin", "layout");
  updateTag(TAG_FORMATIONS);
  redirect("/admin/formations?supprimee=1");
}
