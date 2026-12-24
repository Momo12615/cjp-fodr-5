"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { editionDuFormulaire, editionParCode } from "@/lib/editions";
import { genererCodeLien, lireExpiration } from "@/lib/liens";
import { TAG_PANELISTES } from "@/lib/panelistes";
import { journaliser } from "@/lib/journal";
import { deposerPhoto, lirePhoto } from "@/lib/photoPaneliste";
import { donneesPaneliste, lireSaisiePaneliste, validerPaneliste, type ErreursPaneliste, type SaisiePaneliste } from "@/lib/regles-panelistes";
import { ErreurStockage, supprimer } from "@/lib/stockage";

export type EtatPaneliste = { erreurs?: ErreursPaneliste; saisie?: SaisiePaneliste };

const adresse = (code: string, suite: string) => `/admin/panelistes?edition=${encodeURIComponent(code)}&${suite}`;

function estDoublon(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/** Une fiche par numéro et par édition : vérifié avant d'envoyer la photo (la base le garantit ensuite). */
async function numeroPris(telephone: string | null, evenement: string, saufId?: string): Promise<boolean> {
  if (!telephone) return false;
  const p = await prisma.paneliste.findUnique({ where: { evenement_telephone: { evenement, telephone } }, select: { id: true } });
  return p !== null && p.id !== saufId;
}

const NUMERO_PRIS: ErreursPaneliste = { telephone: "Ce numéro appartient déjà à un autre panéliste." };

const SANS_PHOTO = { photoCle: null, photoFichierId: null, photoType: null, photoLargeur: null, photoHauteur: null, photoTaille: null };

function rafraichir() {
  updateTag(TAG_PANELISTES);
  revalidatePath("/admin", "layout");
}

const ERREUR_STOCKAGE = "La photo n'a pas pu être enregistrée (stockage indisponible). Réessayez.";

export async function creerPaneliste(_: EtatPaneliste, formData: FormData): Promise<EtatPaneliste> {
  const admin = await exigerAdmin();
  const saisie = lireSaisiePaneliste(formData);
  const forum = await editionDuFormulaire(formData);
  const erreurs = validerPaneliste(saisie, forum.panels);
  const photo = await lirePhoto(formData); // facultative : initiales sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };
  const donnees = donneesPaneliste(saisie);
  if (await numeroPris(donnees.telephone, forum.code)) return { erreurs: NUMERO_PRIS, saisie };

  let champsPhoto = {};
  if (photo?.octets && photo.analyse.ok) {
    try {
      champsPhoto = await deposerPhoto(photo.octets, photo.analyse.photo);
    } catch (e) {
      if (e instanceof ErreurStockage) return { erreurs: { general: ERREUR_STOCKAGE }, saisie };
      throw e;
    }
  }

  const dernier = await prisma.paneliste.aggregate({ _max: { ordre: true } });
  const f = await prisma.paneliste.create({
    data: { ...donnees, evenement: forum.code, ordre: (dernier._max.ordre ?? 0) + 1, ...champsPhoto },
    select: { id: true },
  });
  await journaliser(admin.id, "PANELISTE_AJOUTE", f.id, { nom: saisie.nom, panel: saisie.panel });
  rafraichir();
  redirect(adresse(forum.code, "ajoute=1"));
}

export async function modifierPaneliste(id: string, _: EtatPaneliste, formData: FormData): Promise<EtatPaneliste> {
  const admin = await exigerAdmin();
  const saisie = lireSaisiePaneliste(formData);
  const ancien = await prisma.paneliste.findUnique({ where: { id }, select: { panel: true, evenement: true, photoCle: true, photoFichierId: true } });
  if (!ancien) return { erreurs: { general: "Ce panéliste n'existe plus." }, saisie };
  // Le panel déjà enregistré reste accepté, même s'il a été retiré du programme depuis.
  const erreurs = validerPaneliste(saisie, [...((await editionParCode(ancien.evenement))?.panels ?? []), ancien.panel]);
  const photo = await lirePhoto(formData); // facultative : on garde l'ancienne sinon
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };
  const donnees = donneesPaneliste(saisie);
  if (await numeroPris(donnees.telephone, ancien.evenement, id)) return { erreurs: NUMERO_PRIS, saisie };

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

  await prisma.paneliste.update({
    where: { id },
    // Afficher une fiche reçue par un lien, c'est l'accepter.
    data: { ...donnees, ...nouvellePhoto, ...(donnees.visible ? { aValider: false } : {}) },
  });
  // L'ancien fichier n'est supprimé qu'une fois la fiche à jour (jamais de photo manquante).
  if ("photoCle" in nouvellePhoto && ancien.photoCle && ancien.photoFichierId) {
    await supprimer(ancien.photoCle, ancien.photoFichierId).catch(() => undefined);
  }
  await journaliser(admin.id, "PANELISTE_MODIFIE", id, { nom: saisie.nom, panel: saisie.panel });
  rafraichir();
  redirect(adresse(ancien.evenement, "modifie=1"));
}

export async function supprimerPaneliste(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const f = await prisma.paneliste.findUnique({ where: { id }, select: { nom: true, photoCle: true, photoFichierId: true } });
  if (!f) return { erreur: "Ce panéliste n'existe plus." };
  await prisma.paneliste.delete({ where: { id } });
  if (f.photoCle && f.photoFichierId) await supprimer(f.photoCle, f.photoFichierId).catch(() => undefined);
  await journaliser(admin.id, "PANELISTE_SUPPRIME", id, { nom: f.nom });
  rafraichir();
  return {};
}

export async function basculerVisibilitePaneliste(id: string, visible: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const f = await prisma.paneliste.update({ where: { id }, data: { visible, ...(visible ? { aValider: false } : {}) }, select: { nom: true } });
  await journaliser(admin.id, visible ? "PANELISTE_AFFICHE" : "PANELISTE_MASQUE", id, { nom: f.nom });
  rafraichir();
}

/** Échange la place d'un panéliste avec son voisin du même panel (sens -1 : vers le début). */
export async function deplacerPaneliste(id: string, sens: -1 | 1): Promise<void> {
  await exigerAdmin();
  const p = await prisma.paneliste.findUnique({ where: { id }, select: { panel: true, evenement: true } });
  if (!p) return;
  const tous = await prisma.paneliste.findMany({ where: p, orderBy: [{ ordre: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = tous.findIndex((x) => x.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= tous.length) return;
  [tous[i], tous[j]] = [tous[j], tous[i]];
  // Renumérote le panel en un seul lot : l'ordre reste propre même après des suppressions.
  await prisma.$transaction(tous.map((x, rang) => prisma.paneliste.update({ where: { id: x.id }, data: { ordre: rang + 1 } })));
  rafraichir();
}

/* ---------- Liens à partager ---------- */

export type EtatLienPaneliste = { erreur?: string };

export async function creerLienPaneliste(_: EtatLienPaneliste, formData: FormData): Promise<EtatLienPaneliste> {
  const admin = await exigerAdmin();
  const forum = await editionDuFormulaire(formData);
  const libelle = String(formData.get("libelle") ?? "").trim().slice(0, 80);
  const panel = String(formData.get("panel") ?? "") || null;
  const expireLe = lireExpiration(String(formData.get("expireLe") ?? ""));
  if (libelle.length < 2) return { erreur: "Donnez un nom au lien (ex. « Invités panel agriculture »)." };
  if (panel && !forum.panels.includes(panel)) return { erreur: "Ce panel n'existe plus." };
  if (expireLe === "invalide") return { erreur: "Date d'expiration invalide." };

  for (let essai = 0; ; essai++) {
    try {
      await prisma.lienPaneliste.create({
        data: { code: genererCodeLien(12), libelle, panel, expireLe, evenement: forum.code, creeParId: admin.id },
      });
      break;
    } catch (e) {
      if (!estDoublon(e) || essai >= 4) throw e; // code déjà pris (très improbable) : on en tire un autre
    }
  }
  await journaliser(admin.id, "PANELISTE_LIEN_CREE", null, { titre: libelle });
  revalidatePath("/admin/panelistes");
  redirect(adresse(forum.code, "liens=1&lienCree=1"));
}

export async function basculerLienPaneliste(id: string, actif: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienPaneliste.update({ where: { id }, data: { actif }, select: { libelle: true } });
  await journaliser(admin.id, actif ? "PANELISTE_LIEN_ACTIVE" : "PANELISTE_LIEN_DESACTIVE", id, { titre: l.libelle });
  revalidatePath("/admin/panelistes");
}

/** Supprimer un lien : les fiches reçues par lui restent. */
export async function supprimerLienPaneliste(id: string): Promise<void> {
  const admin = await exigerAdmin();
  const l = await prisma.lienPaneliste.delete({ where: { id }, select: { libelle: true } });
  await journaliser(admin.id, "PANELISTE_LIEN_SUPPRIME", id, { titre: l.libelle });
  revalidatePath("/admin/panelistes");
}
