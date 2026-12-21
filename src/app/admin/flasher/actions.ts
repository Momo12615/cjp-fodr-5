"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { estModeleAffiche, estRoleAffiche } from "@/lib/affiche";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";
import { genererCodeLien } from "@/lib/liens";

export type EtatLienFlasher = { erreur?: string };

export async function creerLienFlasher(_: EtatLienFlasher, formData: FormData): Promise<EtatLienFlasher> {
  const admin = await exigerAdmin();
  const libelle = String(formData.get("libelle") ?? "").trim().slice(0, 80);
  const roleSaisi = String(formData.get("role") ?? "").trim();
  const modeleSaisi = String(formData.get("modele") ?? "").trim();
  const expiration = String(formData.get("expireLe") ?? "").trim();

  if (libelle.length < 2) return { erreur: "Donnez un nom au lien (ex. « Panélistes FODR-5 »)." };
  if (roleSaisi && !estRoleAffiche(roleSaisi)) return { erreur: "Rôle inconnu." };
  const role = roleSaisi && estRoleAffiche(roleSaisi) ? roleSaisi : null;
  if (modeleSaisi && !estModeleAffiche(modeleSaisi)) return { erreur: "Modèle inconnu." };
  const modele = modeleSaisi || null;
  let expireLe: Date | null = null;
  if (expiration) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiration)) return { erreur: "Date d'expiration invalide." };
    // Valable jusqu'à la fin de la journée choisie (heure de Guinée = UTC)
    expireLe = new Date(`${expiration}T23:59:59Z`);
    if (Number.isNaN(expireLe.getTime())) return { erreur: "Date d'expiration invalide." };
  }

  for (let essai = 0; ; essai++) {
    try {
      await prisma.lienFlasher.create({ data: { code: genererCodeLien(), libelle, role, modele, expireLe, creeParId: admin.id } });
      break;
    } catch (e) {
      const doublon = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
      if (!doublon || essai >= 4) throw e; // code déjà pris (très improbable) : on en tire un autre
    }
  }
  await journaliser(admin.id, "FLASHER_LIEN_CREE", null, { titre: libelle });
  revalidatePath("/admin/flasher");
  redirect("/admin/flasher?lienCree=1");
}

export async function basculerLienFlasher(id: string, actif: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienFlasher.update({ where: { id }, data: { actif }, select: { libelle: true } });
  await journaliser(admin.id, actif ? "FLASHER_LIEN_ACTIVE" : "FLASHER_LIEN_DESACTIVE", id, { titre: l.libelle });
  revalidatePath("/admin/flasher");
}

export async function supprimerLienFlasher(id: string): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienFlasher.delete({ where: { id }, select: { libelle: true } });
  await journaliser(admin.id, "FLASHER_LIEN_SUPPRIME", id, { titre: l.libelle });
  revalidatePath("/admin/flasher");
}
