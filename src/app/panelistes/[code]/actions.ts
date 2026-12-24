"use server";

import { headers } from "next/headers";

import { CHAMP_PIEGE } from "@/app/inscription/piege";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";
import { trouverLienPaneliste } from "@/lib/liensPanelistes";
import { adresseClient, autoriser } from "@/lib/limiteur";
import { deposerPhoto, lirePhoto } from "@/lib/photoPaneliste";
import { donneesPaneliste, lireSaisiePaneliste, validerPaneliste, type ErreursPaneliste, type SaisiePaneliste } from "@/lib/regles-panelistes";
import { EVENEMENT } from "@/lib/site";
import { ErreurStockage, supprimer } from "@/lib/stockage";

export type EtatFichePaneliste = { erreurs?: ErreursPaneliste; saisie?: SaisiePaneliste; envoyee?: { nom: string; panel: string } };

const DEJA: ErreursPaneliste = { telephone: "Une fiche existe déjà avec ce numéro. Pour la modifier, contactez les organisateurs." };

/**
 * Fiche envoyée par la personne elle-même. Le lien est revérifié à l'envoi. La fiche est créée
 * masquée et « à valider » : rien n'est publié sans l'accord d'un administrateur.
 */
export async function envoyerFichePaneliste(code: string, _: EtatFichePaneliste, formData: FormData): Promise<EtatFichePaneliste> {
  const saisie: SaisiePaneliste = { ...lireSaisiePaneliste(formData), moderateur: false, visible: false };

  const limite = autoriser(`paneliste:${adresseClient(await headers())}`, 10, 5 * 60_000);
  if (!limite.ok) return { erreurs: { general: `Trop d'envois depuis ce réseau. Réessayez dans ${limite.reessayerDans} s.` }, saisie };
  if (String(formData.get(CHAMP_PIEGE) ?? "") !== "") return { erreurs: { general: "Envoi refusé." }, saisie };

  const lien = await trouverLienPaneliste(code, Date.now());
  if (!lien) return { erreurs: { general: "Ce lien n'est plus valide." }, saisie };
  // Lien réservé à un panel : il s'impose, quoi que contienne le formulaire.
  if (lien.panel) saisie.panel = lien.panel;

  const erreurs = validerPaneliste(saisie, EVENEMENT.panels, true);
  const photo = await lirePhoto(formData);
  if (photo && !photo.analyse.ok) erreurs.photo = photo.analyse.erreur;
  if (Object.keys(erreurs).length) return { erreurs, saisie };

  const donnees = donneesPaneliste(saisie);
  const evenement = EVENEMENT.code;
  // Vérifié avant d'envoyer la photo ; la contrainte unique de la base tranche en cas d'envois simultanés.
  if (await prisma.paneliste.count({ where: { evenement, telephone: donnees.telephone } })) return { erreurs: DEJA, saisie };

  let champsPhoto: Awaited<ReturnType<typeof deposerPhoto>> | null = null;
  if (photo?.octets && photo.analyse.ok) {
    try {
      champsPhoto = await deposerPhoto(photo.octets, photo.analyse.photo);
    } catch (e) {
      if (!(e instanceof ErreurStockage)) throw e;
      return { erreurs: { general: "La photo n'a pas pu être enregistrée. Réessayez, ou envoyez la fiche sans photo." }, saisie };
    }
  }

  try {
    const dernier = await prisma.paneliste.aggregate({ _max: { ordre: true } });
    const p = await prisma.paneliste.create({
      data: { ...donnees, evenement, aValider: true, lienId: lien.id, ordre: (dernier._max.ordre ?? 0) + 1, ...champsPhoto },
      select: { id: true },
    });
    await journaliser(null, "PANELISTE_INSCRIT", p.id, { nom: donnees.nom, panel: donnees.panel });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") throw e;
    if (champsPhoto) await supprimer(champsPhoto.photoCle, champsPhoto.photoFichierId).catch(() => undefined);
    return { erreurs: DEJA, saisie };
  }
  return { envoyee: { nom: donnees.nom, panel: donnees.panel } };
}
