"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";
import { analyserLogo, normaliserSiteWeb, TYPES_PARTENAIRE, type TypePartenaire } from "@/lib/logos";
import { TAG_PARTENAIRES } from "@/lib/partenaires";
import { deposer, ErreurStockage, supprimer } from "@/lib/stockage";

export type SaisiePartenaire = { nom: string; siteWeb: string; type: string; visible: boolean };
export type ErreursPartenaire = Partial<Record<"nom" | "siteWeb" | "type" | "logo" | "general", string>>;
export type EtatPartenaire = { erreurs?: ErreursPartenaire; saisie?: SaisiePartenaire };

function lireSaisie(formData: FormData): SaisiePartenaire {
  return {
    nom: String(formData.get("nom") ?? "").trim(),
    siteWeb: String(formData.get("siteWeb") ?? "").trim(),
    type: String(formData.get("type") ?? ""),
    visible: formData.get("visible") === "on",
  };
}

function valider(s: SaisiePartenaire) {
  const erreurs: ErreursPartenaire = {};
  if (s.nom.length < 2) erreurs.nom = "Le nom est obligatoire.";
  else if (s.nom.length > 80) erreurs.nom = "80 caractères au plus.";
  const site = normaliserSiteWeb(s.siteWeb);
  if (site === "invalide") erreurs.siteWeb = "Adresse web invalide (ex. https://exemple.com).";
  if (s.type && !Object.hasOwn(TYPES_PARTENAIRE, s.type)) erreurs.type = "Type inconnu.";
  return {
    erreurs,
    donnees: {
      nom: s.nom,
      siteWeb: site === "invalide" ? null : site,
      type: (s.type || null) as TypePartenaire | null,
      visible: s.visible,
    },
  };
}

/** Lit le fichier envoyé ; null si aucun fichier n'a été choisi. */
async function lireLogo(formData: FormData) {
  const f = formData.get("logo");
  if (!(f instanceof File) || f.size === 0) return null;
  const octets = new Uint8Array(await f.arrayBuffer());
  const analyse = analyserLogo(octets);
  return { octets: analyse.ok ? octets : null, analyse };
}

/** Dépose le logo dans le bucket, sous partenaires/. */
async function envoyerLogo(octets: Uint8Array, type: string, extension: string) {
  const cle = `partenaires/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${extension}`;
  const fichierId = await deposer(cle, octets, type);
  return { cle, fichierId };
}

function rafraichir() {
  updateTag(TAG_PARTENAIRES);
  revalidatePath("/admin", "layout");
}

const ERREUR_STOCKAGE = "Le logo n'a pas pu être enregistré (stockage indisponible). Réessayez.";

export async function creerPartenaire(_: EtatPartenaire, formData: FormData): Promise<EtatPartenaire> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const { erreurs, donnees } = valider(saisie);
  const logo = await lireLogo(formData);
  if (!logo) erreurs.logo = "Choisissez le logo.";
  else if (!logo.analyse.ok) erreurs.logo = logo.analyse.erreur;
  if (Object.keys(erreurs).length || !logo?.octets || !logo.analyse.ok) return { erreurs, saisie };

  const a = logo.analyse.logo;
  let fichier: { cle: string; fichierId: string };
  try {
    fichier = await envoyerLogo(logo.octets, a.type, a.extension);
  } catch (e) {
    if (e instanceof ErreurStockage) return { erreurs: { general: ERREUR_STOCKAGE }, saisie };
    throw e;
  }

  const dernier = await prisma.partenaire.aggregate({ _max: { ordre: true } });
  const p = await prisma.partenaire.create({
    data: {
      ...donnees,
      ordre: (dernier._max.ordre ?? 0) + 1,
      logoCle: fichier.cle,
      logoFichierId: fichier.fichierId,
      logoType: a.type,
      logoLargeur: a.largeur,
      logoHauteur: a.hauteur,
      logoTaille: logo.octets.length,
    },
    select: { id: true },
  });
  await journaliser(admin.id, "PARTENAIRE_AJOUTE", p.id, { nom: donnees.nom });
  rafraichir();
  redirect("/admin/partenaires?ajoute=1");
}

export async function modifierPartenaire(id: string, _: EtatPartenaire, formData: FormData): Promise<EtatPartenaire> {
  const admin = await exigerAdmin();
  const saisie = lireSaisie(formData);
  const { erreurs, donnees } = valider(saisie);
  const logo = await lireLogo(formData); // facultatif : on garde l'ancien sinon
  if (logo && !logo.analyse.ok) erreurs.logo = logo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  const ancien = await prisma.partenaire.findUnique({ where: { id }, select: { logoCle: true, logoFichierId: true } });
  if (!ancien) return { erreurs: { general: "Ce partenaire n'existe plus." }, saisie };

  let nouveauLogo = {};
  if (logo?.octets && logo.analyse.ok) {
    const a = logo.analyse.logo;
    try {
      const f = await envoyerLogo(logo.octets, a.type, a.extension);
      nouveauLogo = {
        logoCle: f.cle,
        logoFichierId: f.fichierId,
        logoType: a.type,
        logoLargeur: a.largeur,
        logoHauteur: a.hauteur,
        logoTaille: logo.octets.length,
      };
    } catch (e) {
      if (e instanceof ErreurStockage) return { erreurs: { general: ERREUR_STOCKAGE }, saisie };
      throw e;
    }
  }

  await prisma.partenaire.update({ where: { id }, data: { ...donnees, ...nouveauLogo } });
  // L'ancien fichier n'est supprimé qu'une fois la fiche à jour (jamais de logo manquant).
  if ("logoCle" in nouveauLogo) await supprimer(ancien.logoCle, ancien.logoFichierId).catch(() => undefined);
  await journaliser(admin.id, "PARTENAIRE_MODIFIE", id, { nom: donnees.nom });
  rafraichir();
  redirect("/admin/partenaires?modifie=1");
}

export async function supprimerPartenaire(id: string): Promise<{ erreur?: string }> {
  const admin = await exigerAdmin();
  const p = await prisma.partenaire.findUnique({ where: { id }, select: { nom: true, logoCle: true, logoFichierId: true } });
  if (!p) return { erreur: "Ce partenaire n'existe plus." };
  await prisma.partenaire.delete({ where: { id } });
  await supprimer(p.logoCle, p.logoFichierId).catch(() => undefined);
  await journaliser(admin.id, "PARTENAIRE_SUPPRIME", id, { nom: p.nom });
  rafraichir();
  return {};
}

export async function basculerVisibilite(id: string, visible: boolean): Promise<void> {
  const admin = await exigerAdmin();
  const p = await prisma.partenaire.update({ where: { id }, data: { visible }, select: { nom: true } });
  await journaliser(admin.id, visible ? "PARTENAIRE_AFFICHE" : "PARTENAIRE_MASQUE", id, { nom: p.nom });
  rafraichir();
}

/** Échange la place d'un partenaire avec son voisin (sens -1 : vers le début). */
export async function deplacerPartenaire(id: string, sens: -1 | 1): Promise<void> {
  await exigerAdmin();
  await prisma.$transaction(
    async (tx) => {
      const tous = await tx.partenaire.findMany({ orderBy: [{ ordre: "asc" }, { createdAt: "asc" }], select: { id: true } });
      const i = tous.findIndex((p) => p.id === id);
      const j = i + sens;
      if (i < 0 || j < 0 || j >= tous.length) return;
      [tous[i], tous[j]] = [tous[j], tous[i]];
      // Renumérote tout : l'ordre reste propre même après des suppressions.
      for (const [rang, p] of tous.entries()) await tx.partenaire.update({ where: { id: p.id }, data: { ordre: rang + 1 } });
    },
    { maxWait: 15_000, timeout: 30_000 },
  );
  rafraichir();
}
