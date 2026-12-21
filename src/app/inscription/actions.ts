"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";

import { TAG_FORMATIONS } from "@/lib/accueil";
import { lireSaisieInscription, nomComplet, validerInscription, type ErreursInscription, type SaisieInscription } from "@/lib/candidats";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { enregistrerInscription } from "@/lib/inscriptions";
import { codeLienValide, etatLien } from "@/lib/liens";
import { adresseClient, autoriser } from "@/lib/limiteur";

import { CHAMP_PIEGE } from "./piege";

export type Confirmation = { nom: string; formation: string; periode: string; lieu: string | null; evenement: string | null };

export type EtatInscriptionPublique = {
  erreurs?: ErreursInscription;
  saisie?: SaisieInscription;
  confirmation?: Confirmation;
};

/**
 * Inscription depuis le formulaire public (`code` vide : formulaire général).
 * Le lien est revérifié à l'envoi : il a pu être désactivé ou expirer depuis l'ouverture de la page.
 */
export async function inscrirePublic(
  code: string,
  _: EtatInscriptionPublique,
  formData: FormData,
): Promise<EtatInscriptionPublique> {
  const saisie = lireSaisieInscription(formData);

  // Plusieurs étudiants partagent souvent la même adresse (wifi du campus, opérateur mobile) : limite large.
  const limite = autoriser(`inscription:${adresseClient(await headers())}`, 30, 5 * 60_000);
  if (!limite.ok) {
    return { erreurs: { general: `Trop d'envois depuis ce réseau. Réessayez dans ${limite.reessayerDans} s.` }, saisie };
  }
  if (String(formData.get(CHAMP_PIEGE) ?? "") !== "") return { erreurs: { general: "Envoi refusé." }, saisie };

  let lienId: string | null = null;
  if (code) {
    const lien = codeLienValide(code)
      ? await prisma.lienInscription.findUnique({
          where: { code },
          select: { id: true, actif: true, expireLe: true, formationId: true },
        })
      : null;
    if (!lien || etatLien(lien, Date.now()) !== "actif") {
      return { erreurs: { general: "Ce lien d'inscription n'est plus valide." }, saisie };
    }
    lienId = lien.id;
    // Lien réservé à une formation : elle s'impose, quoi que contienne le formulaire.
    if (lien.formationId) saisie.formationId = lien.formationId;
  }

  const v = validerInscription(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie };

  const r = await enregistrerInscription(v.donnees, { lienId, origine: "public" });
  if (!r.ok) return { erreurs: r.erreurs, saisie };

  // Places restantes affichées sur l'accueil.
  updateTag(TAG_FORMATIONS);
  return {
    confirmation: {
      nom: nomComplet(v.donnees.prenom, v.donnees.nom),
      formation: r.formation.titre,
      periode: formaterPeriode(r.formation.dateDebut, r.formation.dateFin),
      lieu: r.formation.lieu,
      evenement: r.formation.evenement,
    },
  };
}
