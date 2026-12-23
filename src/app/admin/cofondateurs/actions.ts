"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { TAG_COFONDATEURS } from "@/lib/cofondateurs";
import { journaliser } from "@/lib/journal";
import { analyserPhoto, type PhotoAnalyse } from "@/lib/photos";
import { validerCoFondateur, type ErreursCoFondateur, type SaisieCoFondateur } from "@/lib/regles-cofondateurs";
import { deposer, ErreurStockage, supprimer } from "@/lib/stockage";

export type EtatCoFondateur = { erreurs?: ErreursCoFondateur; saisie?: SaisieCoFondateur };

function lireSaisie(formData: FormData): SaisieCoFondateur {
  return {
    nom: String(formData.get("nom") ?? "").trim(),
    role: String(formData.get("role") ?? "").trim().replace(/\s+/g, " "),
    parcours: String(formData.get("parcours") ?? "").trim().replace(/\s+/g, " "),
    bio: String(formData.get("bio") ?? "").trim().replace(/\s+/g, " "),
    visible: formData.get("visible") === "on",
  };
}

function donnees(s: SaisieCoFondateur) {
  return { nom: s.nom, role: s.role, parcours: s.parcours || null, bio: s.bio || null, visible: s.visible };
}

/** Lit le fichier envoyé ; null si aucun fichier n'a été choisi. */
async function lirePhoto(formData: FormData) {
  const f = formData.get("photo");
  if (!(f instanceof File) || f.size === 0) return null;
  const octets = new Uint8Array(await f.arrayBuffer());
  const analyse = analyserPhoto(octets);
  return { octets: analyse.ok ? octets : null, analyse };
}

/** Dépose la photo dans le bucket, sous cofondateurs/, et rend les champs à enregistrer. */
async function deposerPhoto(octets: Uint8Array, a: PhotoAnalyse) {
  const cle = `cofondateurs/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${a.extension}`;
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
  updateTag(TAG_COFONDATEURS);
  revalidatePath("/admin", "layout");
}

const ERREUR_STOCKAGE = "La photo n'a pas pu être enregistrée (stockage indisponible). Réessayez.";

export async function creerCoFondateur(_: EtatCoFondateur, formData: FormData): Promise<EtatCoFondateur> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = validerCoFondateur(saisie);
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

  const dernier = await prisma.coFondateur.aggregate({ _max: { ordre: true } });
  const f = await prisma.coFondateur.create({
    data: { ...donnees(saisie), ordre: (dernier._max.ordre ?? 0) + 1, ...champsPhoto },
    select: { id: true },
  });
  await journaliser(admin.id, "COFONDATEUR_AJOUTE", f.id, { nom: saisie.nom, role: saisie.role });
  rafraichir();
  redirect("/admin/cofondateurs?ajoute=1");
}

export async function modifierCoFondateur(id: string, _: EtatCoFondateur, formData: FormData): Promise<EtatCoFondateur> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = validerCoFondateur(saisie);
  const photo = await lirePhoto(formData); // facultative : on garde l'ancienne sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  const ancien = await prisma.coFondateur.findUnique({ where: { id }, select: { photoCle: true, photoFichierId: true } });
  if (!ancien) return { erreurs: { general: "Ce co-fondateur n'existe plus." }, saisie };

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

  await prisma.coFondateur.update({ where: { id }, data: { ...donnees(saisie), ...nouvellePhoto } });
  // L'ancien fichier n'est supprimé qu'une fois la fiche à jour (jamais de photo manquante).
  if ("photoCle" in nouvellePhoto && ancien.photoCle && ancien.photoFichierId) {
    await supprimer(ancien.photoCle, ancien.photoFichierId).catch(() => undefined);
  }
  await journaliser(admin.id, "COFONDATEUR_MODIFIE", id, { nom: saisie.nom, role: saisie.role });
  rafraichir();
  redirect("/admin/cofondateurs?modifie=1");
}

export async function supprimerCoFondateur(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const f = await prisma.coFondateur.findUnique({ where: { id }, select: { nom: true, photoCle: true, photoFichierId: true } });
  if (!f) return { erreur: "Ce co-fondateur n'existe plus." };
  await prisma.coFondateur.delete({ where: { id } });
  if (f.photoCle && f.photoFichierId) await supprimer(f.photoCle, f.photoFichierId).catch(() => undefined);
  await journaliser(admin.id, "COFONDATEUR_SUPPRIME", id, { nom: f.nom });
  rafraichir();
  return {};
}

export async function basculerVisibiliteCoFondateur(id: string, visible: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const f = await prisma.coFondateur.update({ where: { id }, data: { visible }, select: { nom: true } });
  await journaliser(admin.id, visible ? "COFONDATEUR_AFFICHE" : "COFONDATEUR_MASQUE", id, { nom: f.nom });
  rafraichir();
}

/** Échange la place d'un co-fondateur avec son voisin (sens -1 : vers le début). Sans transaction interactive. */
export async function deplacerCoFondateur(id: string, sens: -1 | 1): Promise<void> {
  await exigerAdmin();
  const tous = await prisma.coFondateur.findMany({ orderBy: [{ ordre: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = tous.findIndex((f) => f.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= tous.length) return;
  [tous[i], tous[j]] = [tous[j], tous[i]];
  // Renumérote tout en un seul lot : l'ordre reste propre même après des suppressions.
  await prisma.$transaction(tous.map((f, rang) => prisma.coFondateur.update({ where: { id: f.id }, data: { ordre: rang + 1 } })));
  rafraichir();
}
