"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
import { TAG_FORMATIONS } from "@/lib/accueil";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { editionEnCoursDirecte, TAG_EDITION } from "@/lib/editions";
import { versDate } from "@/lib/formations";
import { journaliser } from "@/lib/journal";
import { TAG_COMITE } from "@/lib/comite";
import { TAG_PANELISTES } from "@/lib/panelistes";
import { deposerPhoto, lirePhoto } from "@/lib/photoPaneliste";
import { lireSaisieEdition, panelsRenommes, validerEdition, type ErreursEdition, type SaisieEdition } from "@/lib/regles-editions";
import { PHOTOS_BILAN_MAX, validerBilan, type ErreursBilan, type SaisieBilan } from "@/lib/regles-parcours";
import { ErreurStockage, supprimer } from "@/lib/stockage";

export type EtatEdition = { erreurs?: ErreursEdition; saisie?: SaisieEdition };

/** Accueil, comité, pied de page, formulaires et affiches suivent l'édition en cours. */
function rafraichir() {
  updateTag(TAG_EDITION);
  updateTag(TAG_FORMATIONS);
  updateTag(TAG_PANELISTES);
  updateTag(TAG_COMITE);
  revalidatePath("/admin", "layout");
}

function enDonnees(s: SaisieEdition) {
  const { code, edition, nom, theme, sousTheme, panels, lieu } = s;
  return { code, edition, nom, theme, sousTheme, panels, lieu, debut: versDate(s.debut), fin: versDate(s.fin) };
}

function estDoublon(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}
const CODE_PRIS: ErreursEdition = { code: "Une édition porte déjà ce code." };

/** Tout ce qui porte le code de l'édition : il ne peut alors plus changer, ni l'édition être supprimée. */
async function estUtilisee(code: string): Promise<boolean> {
  const [formations, panelistes, liens, comite, certificats] = await Promise.all([
    prisma.formation.count({ where: { evenement: code } }),
    prisma.paneliste.count({ where: { evenement: code } }),
    prisma.lienPaneliste.count({ where: { evenement: code } }),
    prisma.membreComite.count({ where: { evenement: code } }),
    prisma.certificat.count({ where: { evenement: code } }),
  ]);
  return formations + panelistes + liens + comite + certificats > 0;
}

export async function creerEdition(_: EtatEdition, formData: FormData): Promise<EtatEdition> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieEdition(formData);
  const erreurs = validerEdition(saisie);
  if (Object.keys(erreurs).length) return { erreurs, saisie };
  let id: string;
  try {
    ({ id } = await prisma.edition.create({ data: enDonnees(saisie), select: { id: true } }));
  } catch (e) {
    if (estDoublon(e)) return { erreurs: CODE_PRIS, saisie };
    throw e;
  }
  await journaliser(admin.id, "EDITION_CREEE", id, { titre: saisie.code });
  rafraichir();
  redirect("/admin/editions?creee=1");
}

export async function modifierEdition(id: string, _: EtatEdition, formData: FormData): Promise<EtatEdition> {
  const admin = await exigerAdmin();
  const saisie = lireSaisieEdition(formData);
  const ancienne = await prisma.edition.findUnique({ where: { id }, select: { code: true, panels: true } });
  if (!ancienne) return { erreurs: { general: "Cette édition n'existe plus." }, saisie };
  const erreurs = validerEdition(saisie);
  if (!erreurs.code && saisie.code !== ancienne.code && (await estUtilisee(ancienne.code))) {
    erreurs.code = `Des formations, panélistes, membres du comité ou certificats portent déjà le code ${ancienne.code} : il ne peut plus changer.`;
  }
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  // Panel renommé : les fiches et les liens suivent. Les identifiants sont lus avant toute écriture,
  // pour que deux intitulés échangés ne se mélangent pas.
  const renommes = await Promise.all(
    panelsRenommes(saisie, ancienne.panels).map(async ({ de, vers }) => {
      const where = { evenement: ancienne.code, panel: de };
      const [fiches, liens] = await Promise.all([
        prisma.paneliste.findMany({ where, select: { id: true } }),
        prisma.lienPaneliste.findMany({ where, select: { id: true } }),
      ]);
      return { vers, fiches: fiches.map((x) => x.id), liens: liens.map((x) => x.id) };
    }),
  );
  try {
    await prisma.$transaction([
      prisma.edition.update({ where: { id }, data: enDonnees(saisie) }),
      ...renommes.flatMap((r) => [
        prisma.paneliste.updateMany({ where: { id: { in: r.fiches } }, data: { panel: r.vers } }),
        prisma.lienPaneliste.updateMany({ where: { id: { in: r.liens } }, data: { panel: r.vers } }),
      ]),
    ]);
  } catch (e) {
    if (estDoublon(e)) return { erreurs: CODE_PRIS, saisie };
    throw e;
  }
  await journaliser(admin.id, "EDITION_MODIFIEE", id, { titre: saisie.code });
  rafraichir();
  redirect("/admin/editions?modifiee=1");
}

/** Une seule édition en cours : c'est un réglage unique, le changement est immédiat et réversible. */
export async function mettreEditionEnCours(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const e = await prisma.edition.findUnique({ where: { id }, select: { code: true } });
  if (!e) return { erreur: "Cette édition n'existe plus." };
  await prisma.reglages.upsert({ where: { id: "global" }, create: { id: "global", editionId: id }, update: { editionId: id } });
  await journaliser(admin.id, "EDITION_EN_COURS", id, { titre: e.code });
  rafraichir();
  return {};
}

export async function supprimerEdition(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const e = await prisma.edition.findUnique({ where: { id }, select: { code: true } });
  if (!e) redirect("/admin/editions");
  if ((await editionEnCoursDirecte()).code === e.code) return { erreur: "C'est l'édition en cours : choisissez-en d'abord une autre." };
  if (await estUtilisee(e.code)) return { erreur: `Des formations, panélistes, liens, membres du comité ou certificats sont rattachés à ${e.code}.` };
  const photos = await prisma.photoEdition.findMany({ where: { editionId: id }, select: { photoCle: true, photoFichierId: true } });
  await prisma.edition.delete({ where: { id } });
  await Promise.all(photos.map((p) => supprimer(p.photoCle, p.photoFichierId).catch(() => undefined)));
  await journaliser(admin.id, "EDITION_SUPPRIMEE", id, { titre: e.code });
  rafraichir();
  redirect("/admin/editions?supprimee=1");
}

/* ---------- Bilan (« Notre parcours ») ---------- */

export type EtatBilan = { erreurs?: ErreursBilan; saisie?: SaisieBilan };

export async function enregistrerBilan(id: string, _: EtatBilan, formData: FormData): Promise<EtatBilan> {
  const admin = await exigerAdmin();
  const lire = (cle: string) => String(formData.get(cle) ?? "").trim().replace(/\s+/g, " ");
  const saisie: SaisieBilan = { participants: lire("participants"), citation: lire("citation"), citationAuteur: lire("citationAuteur") };
  const erreurs = validerBilan(saisie);
  if (Object.keys(erreurs).length) return { erreurs, saisie };
  const { count } = await prisma.edition.updateMany({
    where: { id },
    data: { ...saisie, participants: saisie.participants ? Number(saisie.participants) : null },
  });
  if (count === 0) return { erreurs: { general: "Cette édition n'existe plus." }, saisie };
  await journaliser(admin.id, "EDITION_MODIFIEE", id, { bilan: true });
  rafraichir();
  redirect("/admin/editions?modifiee=1");
}

/** Une photo à la fois, enregistrée tout de suite (réduite dans le navigateur, revérifiée ici). */
export async function ajouterPhotoEdition(id: string, formData: FormData): Promise<{ erreur?: string }> {
  await exigerAdmin();
  const e = await prisma.edition.findUnique({ where: { id }, select: { _count: { select: { photos: true } } } });
  if (!e) return { erreur: "Cette édition n'existe plus." };
  if (e._count.photos >= PHOTOS_BILAN_MAX) return { erreur: `${PHOTOS_BILAN_MAX} photos au plus : retirez-en une d'abord.` };
  const photo = await lirePhoto(formData);
  if (!photo) return { erreur: "Choisissez une photo." };
  if (!photo.octets || !photo.analyse.ok) return { erreur: photo.analyse.ok ? "Photo illisible." : photo.analyse.erreur };
  try {
    await prisma.photoEdition.create({ data: { editionId: id, ...(await deposerPhoto(photo.octets, photo.analyse.photo, "editions")) } });
  } catch (err) {
    if (err instanceof ErreurStockage) return { erreur: "La photo n'a pas pu être enregistrée (stockage indisponible). Réessayez." };
    throw err;
  }
  rafraichir();
  return {};
}

export async function retirerPhotoEdition(photoId: string): Promise<void> {
  await exigerAdmin();
  const p = await prisma.photoEdition.findUnique({ where: { id: photoId }, select: { photoCle: true, photoFichierId: true } });
  if (!p) return;
  await prisma.photoEdition.delete({ where: { id: photoId } });
  await supprimer(p.photoCle, p.photoFichierId).catch(() => undefined);
  rafraichir();
}
