"use server";

import { revalidatePath, updateTag } from "next/cache";

import { exigerAdmin } from "@/lib/auth/dal";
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
