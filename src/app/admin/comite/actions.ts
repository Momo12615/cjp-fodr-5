"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";
import { TAG_COMITE } from "@/lib/comite";
import { prisma } from "@/lib/db";
import { editionDuFormulaire, editionParCode } from "@/lib/editions";
import { journaliser } from "@/lib/journal";
import { estPoleComite, type PoleComite } from "@/lib/organigramme";
import { analyserPhoto, type PhotoAnalyse } from "@/lib/photos";
import { deposer, ErreurStockage, supprimer } from "@/lib/stockage";

export type SaisieMembre = { nom: string; poste: string; pole: string; visible: boolean };
export type ErreursMembre = Partial<Record<"nom" | "poste" | "pole" | "photo" | "general", string>>;
export type EtatMembre = { erreurs?: ErreursMembre; saisie?: SaisieMembre };

function lireSaisie(formData: FormData): SaisieMembre {
  return {
    nom: String(formData.get("nom") ?? "").trim(),
    poste: String(formData.get("poste") ?? "").trim(),
    pole: String(formData.get("pole") ?? ""),
    visible: formData.get("visible") === "on",
  };
}

function valider(s: SaisieMembre): ErreursMembre {
  const erreurs: ErreursMembre = {};
  if (s.nom.length < 2) erreurs.nom = "Le nom est obligatoire.";
  else if (s.nom.length > 80) erreurs.nom = "80 caractères au plus.";
  if (s.poste.length < 2) erreurs.poste = "Indiquez le poste (ex. Président, Trésorière).";
  else if (s.poste.length > 60) erreurs.poste = "60 caractères au plus.";
  if (!estPoleComite(s.pole)) erreurs.pole = "Choisissez le pôle.";
  return erreurs;
}

function donnees(s: SaisieMembre) {
  return { nom: s.nom, poste: s.poste, pole: s.pole as PoleComite, visible: s.visible };
}

/** Lit le fichier envoyé ; null si aucun fichier n'a été choisi. */
async function lirePhoto(formData: FormData) {
  const f = formData.get("photo");
  if (!(f instanceof File) || f.size === 0) return null;
  const octets = new Uint8Array(await f.arrayBuffer());
  const analyse = analyserPhoto(octets);
  return { octets: analyse.ok ? octets : null, analyse };
}

/** Dépose la photo dans le bucket, sous comite/, et rend les champs à enregistrer. */
async function deposerPhoto(octets: Uint8Array, a: PhotoAnalyse) {
  const cle = `comite/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${a.extension}`;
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
  updateTag(TAG_COMITE);
  revalidatePath("/admin", "layout");
}

const adresse = (code: string, suite: string) => `/admin/comite?edition=${encodeURIComponent(code)}&${suite}`;

/** Supprime un fichier photo, sauf si la fiche d'une autre édition s'en sert encore (comité repris). */
async function supprimerPhotoInutilisee(m: { photoCle: string | null; photoFichierId: string | null }) {
  if (!m.photoCle || !m.photoFichierId) return;
  if ((await prisma.membreComite.count({ where: { photoCle: m.photoCle } })) > 0) return;
  await supprimer(m.photoCle, m.photoFichierId).catch(() => undefined);
}

const ERREUR_STOCKAGE = "La photo n'a pas pu être enregistrée (stockage indisponible). Réessayez.";

export async function creerMembre(_: EtatMembre, formData: FormData): Promise<EtatMembre> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = valider(saisie);
  const photo = await lirePhoto(formData); // facultative : pictogramme sinon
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

  const { code: evenement } = await editionDuFormulaire(formData);
  const dernier = await prisma.membreComite.aggregate({ where: { evenement }, _max: { ordre: true } });
  const m = await prisma.membreComite.create({
    data: { ...donnees(saisie), evenement, ordre: (dernier._max.ordre ?? 0) + 1, ...champsPhoto },
    select: { id: true },
  });
  await journaliser(admin.id, "COMITE_MEMBRE_AJOUTE", m.id, { nom: saisie.nom, poste: saisie.poste });
  rafraichir();
  redirect(adresse(evenement, "ajoute=1"));
}

export async function modifierMembre(id: string, _: EtatMembre, formData: FormData): Promise<EtatMembre> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const erreurs = valider(saisie);
  const photo = await lirePhoto(formData); // facultative : on garde l'ancienne sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  const ancien = await prisma.membreComite.findUnique({ where: { id }, select: { evenement: true, photoCle: true, photoFichierId: true } });
  if (!ancien) return { erreurs: { general: "Ce membre n'existe plus." }, saisie };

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

  await prisma.membreComite.update({ where: { id }, data: { ...donnees(saisie), ...nouvellePhoto } });
  // L'ancien fichier n'est supprimé qu'une fois la fiche à jour (jamais de photo manquante).
  if ("photoCle" in nouvellePhoto) await supprimerPhotoInutilisee(ancien);
  await journaliser(admin.id, "COMITE_MEMBRE_MODIFIE", id, { nom: saisie.nom, poste: saisie.poste });
  rafraichir();
  redirect(adresse(ancien.evenement, "modifie=1"));
}

export async function supprimerMembre(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const m = await prisma.membreComite.findUnique({ where: { id }, select: { nom: true, photoCle: true, photoFichierId: true } });
  if (!m) return { erreur: "Ce membre n'existe plus." };
  await prisma.membreComite.delete({ where: { id } });
  await supprimerPhotoInutilisee(m);
  await journaliser(admin.id, "COMITE_MEMBRE_SUPPRIME", id, { nom: m.nom });
  rafraichir();
  return {};
}

export async function basculerVisibiliteMembre(id: string, visible: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const m = await prisma.membreComite.update({ where: { id }, data: { visible }, select: { nom: true } });
  await journaliser(admin.id, visible ? "COMITE_MEMBRE_AFFICHE" : "COMITE_MEMBRE_MASQUE", id, { nom: m.nom });
  rafraichir();
}

/** Échange la place d'un membre avec son voisin du même pôle (sens -1 : vers le début). Sans transaction interactive. */
export async function deplacerMembre(id: string, sens: -1 | 1): Promise<void> {
  await exigerAdmin();
  const membre = await prisma.membreComite.findUnique({ where: { id }, select: { pole: true, evenement: true } });
  if (!membre) return;
  // L'ordre compte à l'intérieur d'un pôle (un étage de l'organigramme), pour une édition.
  const tous = await prisma.membreComite.findMany({
    where: membre,
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const i = tous.findIndex((m) => m.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= tous.length) return;
  [tous[i], tous[j]] = [tous[j], tous[i]];
  // Renumérote tout en un seul lot : l'ordre reste propre même après des suppressions.
  await prisma.$transaction(tous.map((m, rang) => prisma.membreComite.update({ where: { id: m.id }, data: { ordre: rang + 1 } })));
  rafraichir();
}

/**
 * Reprend le comité d'une autre édition (postes, ordre, photos), quand celui de `vers` est encore
 * vide. Les fiches sont indépendantes ensuite ; seuls les fichiers photo sont partagés.
 */
export async function reprendreComite(depuis: string, vers: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  if (!(await editionParCode(vers))) return { erreur: "Cette édition n'existe plus." };
  if ((await prisma.membreComite.count({ where: { evenement: vers } })) > 0) return { erreur: `Le comité du ${vers} a déjà des membres.` };
  const membres = await prisma.membreComite.findMany({
    where: { evenement: depuis },
    omit: { id: true, evenement: true, createdAt: true, updatedAt: true },
  });
  if (membres.length === 0) return { erreur: `Aucun membre au ${depuis}.` };
  await prisma.membreComite.createMany({ data: membres.map((m) => ({ ...m, evenement: vers })) });
  await journaliser(admin.id, "COMITE_REPRIS", null, { titre: `${depuis} → ${vers}`, membres: membres.length });
  rafraichir();
  return {};
}
