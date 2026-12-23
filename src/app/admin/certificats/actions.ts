"use server";

import { revalidatePath, updateTag } from "next/cache";

import { TAG_FORMATIONS } from "@/lib/accueil";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { delivrerCertificats } from "@/lib/delivrance";
import { journaliser } from "@/lib/journal";
import { estModele, MODELES } from "@/lib/pdf/modeles";
import { enregistrerReglages, TAG_REGLAGES } from "@/lib/reglages";

/** Modèle utilisé pour tous les certificats téléchargés. */
export async function choisirModele(id: string): Promise<void> {
  const admin = await exigerAdmin();
  if (!estModele(id)) return;
  await enregistrerReglages({ modeleCertificat: id });
  await journaliser(admin.id, "MODELE_CERTIFICAT_CHOISI", id, { titre: MODELES[id].nom });
  updateTag(TAG_REGLAGES);
  revalidatePath("/admin", "layout");
}

/** Ouvre ou ferme le téléchargement des certificats sur l'accueil et la page de vérification. */
export async function basculerTelechargements(ouvrir: boolean): Promise<void> {
  const admin = await exigerAdmin();
  await enregistrerReglages({ telechargementsOuverts: ouvrir });
  await journaliser(admin.id, ouvrir ? "TELECHARGEMENTS_OUVERTS" : "TELECHARGEMENTS_FERMES");
  updateTag(TAG_REGLAGES);
  revalidatePath("/admin", "layout");
}

export type ResultatDelivrance = { ok: true; nombre: number } | { ok: false; erreur: string };

function apresDelivrance() {
  updateTag(TAG_FORMATIONS); // accueil : bilan des éditions (nombre de certificats)
  revalidatePath("/admin", "layout");
}

/** Délivre les certificats de toutes les inscriptions éligibles d'une formation. */
export async function delivrerFormation(formationId: string): Promise<ResultatDelivrance> {
  const admin = await exigerAdmin();
  const formation = await prisma.formation.findUnique({ where: { id: String(formationId) }, select: { id: true, titre: true } });
  if (!formation) return { ok: false, erreur: "Formation introuvable." };
  try {
    const nombre = await delivrerCertificats({ formationId: formation.id });
    if (nombre > 0) await journaliser(admin.id, "CERTIFICATS_DELIVRES", formation.id, { titre: formation.titre, nombre });
    apresDelivrance();
    return { ok: true, nombre };
  } catch {
    return { ok: false, erreur: "La délivrance a échoué. Vérifiez la connexion et réessayez." };
  }
}

/** Délivre le certificat d'une seule inscription (fiche candidat). */
export async function delivrerInscription(inscriptionId: string): Promise<ResultatDelivrance> {
  const admin = await exigerAdmin();
  const i = await prisma.inscription.findUnique({
    where: { id: String(inscriptionId) },
    select: { id: true, candidatId: true, formation: { select: { titre: true } }, candidat: { select: { prenom: true, nom: true } } },
  });
  if (!i) return { ok: false, erreur: "Inscription introuvable." };
  try {
    const nombre = await delivrerCertificats({ id: i.id });
    if (nombre === 0) return { ok: false, erreur: "Cette inscription n'est pas éligible ou a déjà un certificat." };
    await journaliser(admin.id, "CERTIFICATS_DELIVRES", i.candidatId, {
      titre: `${i.candidat.prenom} ${i.candidat.nom} — ${i.formation.titre}`,
      nombre,
    });
    apresDelivrance();
    return { ok: true, nombre };
  } catch {
    return { ok: false, erreur: "La délivrance a échoué. Vérifiez la connexion et réessayez." };
  }
}

/**
 * Révoque un certificat (ou annule la révocation). Le certificat reste en base : la recherche ne
 * le trouve plus, le téléchargement est refusé et la page de vérification affiche « révoqué ».
 */
export async function changerRevocation(code: string, revoquer: boolean): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const c = await prisma.certificat.findUnique({ where: { code: String(code) }, select: { id: true, nomAffiche: true, revoque: true } });
  if (!c) return { erreur: "Ce certificat n'existe plus." };
  if (c.revoque !== revoquer) {
    await prisma.certificat.update({ where: { id: c.id }, data: { revoque: revoquer } });
    await journaliser(admin.id, revoquer ? "CERTIFICAT_REVOQUE" : "CERTIFICAT_RETABLI", c.id, { titre: `${c.nomAffiche} — ${code}` });
  }
  apresDelivrance();
  return {};
}
