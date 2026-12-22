"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { TAG_FORMATEURS } from "@/lib/formateurs";
import { journaliser } from "@/lib/journal";
import { analyserPhoto, type PhotoAnalyse } from "@/lib/photos";
import { validerFormateur, type ErreursFormateur, type SaisieFormateur } from "@/lib/regles-formateurs";
import { deposer, ErreurStockage, supprimer } from "@/lib/stockage";

export type EtatFormateur = { erreurs?: ErreursFormateur; saisie?: SaisieFormateur };

function lireSaisie(formData: FormData): SaisieFormateur {
  return {
    nom: String(formData.get("nom") ?? "").trim(),
    specialite: String(formData.get("specialite") ?? "").trim(),
    fonction: String(formData.get("fonction") ?? "").trim().replace(/\s+/g, " "),
    bio: String(formData.get("bio") ?? "").trim().replace(/\s+/g, " "),
    visible: formData.get("visible") === "on",
  };
}

function donnees(s: SaisieFormateur) {
  return { nom: s.nom, specialite: s.specialite, fonction: s.fonction || null, bio: s.bio || null, visible: s.visible };
}

/** Lit le fichier envoyé ; null si aucun fichier n'a été choisi. */
async function lirePhoto(formData: FormData) {
  const f = formData.get("photo");
  if (!(f instanceof File) || f.size === 0) return null;
  const octets = new Uint8Array(await f.arrayBuffer());
  const analyse = analyserPhoto(octets);
  return { octets: analyse.ok ? octets : null, analyse };
}

/** Dépose la photo dans le bucket, sous formateurs/, et rend les champs à enregistrer. */
async function deposerPhoto(octets: Uint8Array, a: PhotoAnalyse) {
  const cle = `formateurs/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${a.extension}`;
  const fichierId = await deposer(cle, octets, a.type);
  return {
    photoCle: cle,
    photoFichierId: fichierId,
    photoType: a.type,
    photoLargeur: a.largeur,
    photoHauteur: a.hauteur,
    photoTaille: octets.length,
  };
}

const SANS_PHOTO = { photoCle: null, photoFichierId: null, photoType: null, photoLargeur: null, photoHauteur: null, photoTaille: null };

function rafraichir() {
  updateTag(TAG_FORMATEURS);
  revalidatePath("/admin", "layout");
}

const ERREUR_STOCKAGE = "La photo n'a pas pu être enregistrée (stockage indisponible). Réessayez.";

export async function creerFormateur(_: EtatFormateur, formData: FormData): Promise<EtatFormateur> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = validerFormateur(saisie);
  const photo = await lirePhoto(formData); // facultative : initiales sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  let champsPhoto = {};
  if (photo?.octets && photo.analyse.ok) {
    try {
      champsPhoto = await deposerPhoto(photo.octets, photo.analyse.photo);
    } catch (e) {
      if (e instanceof ErreurStockage) return { erreurs: { general: ERREUR_STOCKAGE }, saisie };
      throw e;
    }
  }

  const dernier = await prisma.formateur.aggregate({ _max: { ordre: true } });
  const f = await prisma.formateur.create({
    data: { ...donnees(saisie), ordre: (dernier._max.ordre ?? 0) + 1, ...champsPhoto },
    select: { id: true },
  });
  await journaliser(admin.id, "FORMATEUR_AJOUTE", f.id, { nom: saisie.nom, specialite: saisie.specialite });
  rafraichir();
  redirect("/admin/formateurs?ajoute=1");
}

export async function modifierFormateur(id: string, _: EtatFormateur, formData: FormData): Promise<EtatFormateur> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = validerFormateur(saisie);
  const photo = await lirePhoto(formData); // facultative : on garde l'ancienne sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  const ancien = await prisma.formateur.findUnique({ where: { id }, select: { photoCle: true, photoFichierId: true } });
  if (!ancien) return { erreurs: { general: "Ce formateur n'existe plus." }, saisie };

  const retirer = formData.get("retirerPhoto") === "on";
  let nouvellePhoto = {};
  if (photo?.octets && photo.analyse.ok) {
    try {
      nouvellePhoto = await deposerPhoto(photo.octets, photo.analyse.photo);
    } catch (e) {
      if (e instanceof ErreurStockage) return { erreurs: { general: ERREUR_STOCKAGE }, saisie };
      throw e;
    }
  } else if (retirer) {
    nouvellePhoto = SANS_PHOTO;
  }

  await prisma.formateur.update({ where: { id }, data: { ...donnees(saisie), ...nouvellePhoto } });
  // L'ancien fichier n'est supprimé qu'une fois la fiche à jour (jamais de photo manquante).
  if ("photoCle" in nouvellePhoto && ancien.photoCle && ancien.photoFichierId) {
    await supprimer(ancien.photoCle, ancien.photoFichierId).catch(() => undefined);
  }
  await journaliser(admin.id, "FORMATEUR_MODIFIE", id, { nom: saisie.nom, specialite: saisie.specialite });
  rafraichir();
  redirect("/admin/formateurs?modifie=1");
}

export async function supprimerFormateur(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const f = await prisma.formateur.findUnique({ where: { id }, select: { nom: true, photoCle: true, photoFichierId: true } });
  if (!f) return { erreur: "Ce formateur n'existe plus." };
  await prisma.formateur.delete({ where: { id } });
  if (f.photoCle && f.photoFichierId) await supprimer(f.photoCle, f.photoFichierId).catch(() => undefined);
  await journaliser(admin.id, "FORMATEUR_SUPPRIME", id, { nom: f.nom });
  rafraichir();
  return {};
}

export async function basculerVisibiliteFormateur(id: string, visible: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const f = await prisma.formateur.update({ where: { id }, data: { visible }, select: { nom: true } });
  await journaliser(admin.id, visible ? "FORMATEUR_AFFICHE" : "FORMATEUR_MASQUE", id, { nom: f.nom });
  rafraichir();
}

/** Échange la place d'un formateur avec son voisin (sens -1 : vers le début). Sans transaction interactive. */
export async function deplacerFormateur(id: string, sens: -1 | 1): Promise<void> {
  await exigerAdmin();
  const tous = await prisma.formateur.findMany({ orderBy: [{ ordre: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = tous.findIndex((f) => f.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= tous.length) return;
  [tous[i], tous[j]] = [tous[j], tous[i]];
  // Renumérote tout en un seul lot : l'ordre reste propre même après des suppressions.
  await prisma.$transaction(tous.map((f, rang) => prisma.formateur.update({ where: { id: f.id }, data: { ordre: rang + 1 } })));
  rafraichir();
}
