"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";

import { nouveauJeton } from "@/lib/auth/jetons";
import { envoyerCourriel } from "@/lib/courriel";
import { prisma } from "@/lib/db";
import { journaliser } from "@/lib/journal";
import { adresseClient, autoriser } from "@/lib/limiteur";
import { origineSure } from "@/lib/origine";
import {
  DEMANDES_MAX_PAR_HEURE,
  DUREE_REINITIALISATION_MS,
  htmlReinitialisation,
  SUJET_REINITIALISATION,
  texteReinitialisation,
} from "@/lib/reinitialisation";

export type EtatDemande = { envoye?: boolean; email?: string; erreur?: string };

const schema = z.string().trim().toLowerCase().max(160).pipe(z.email());

/**
 * La réponse est la même que le compte existe ou non, et l'envoi se fait après la réponse (`after`) :
 * ni le message ni le temps d'attente ne révèlent quelles adresses ont un compte.
 */
export async function demanderReinitialisation(_: EtatDemande, formData: FormData): Promise<EtatDemande> {
  const saisie = String(formData.get("email") ?? "").slice(0, 200);
  const r = schema.safeParse(saisie);
  if (!r.success) return { erreur: "Adresse e-mail invalide.", email: saisie };
  if (!autoriser(`oubli:${adresseClient(await headers())}`, 5, 15 * 60_000).ok) {
    return { erreur: "Trop de demandes. Réessayez dans 15 minutes.", email: saisie };
  }
  const origine = await origineSure();
  after(async () => {
    try {
      await envoyerLien(r.data, origine);
    } catch (e) {
      console.error("Mot de passe oublié : échec", e instanceof Error ? e.message : e);
    }
  });
  return { envoye: true, email: r.data };
}

async function envoyerLien(email: string, origine: string | null): Promise<void> {
  const admin = await prisma.admin.findUnique({ where: { email }, select: { id: true, nom: true, actif: true } });
  if (!admin?.actif) return;
  if (!origine) throw new Error("SITE_URL n'est pas définie : aucun lien envoyé.");

  const recentes = await prisma.reinitialisation.count({
    where: { adminId: admin.id, createdAt: { gte: new Date(Date.now() - 60 * 60_000) } },
  });
  if (recentes >= DEMANDES_MAX_PAR_HEURE) return;

  const { jeton, hash } = nouveauJeton();
  await prisma.reinitialisation.create({
    data: { adminId: admin.id, jetonHash: hash, expireLe: new Date(Date.now() + DUREE_REINITIALISATION_MS) },
  });
  const contenu = { nom: admin.nom, lien: `${origine}/reinitialisation/${jeton}` };
  let envoye = true;
  try {
    await envoyerCourriel({
      a: email,
      sujet: SUJET_REINITIALISATION,
      texte: texteReinitialisation(contenu),
      html: (cidLogo) => htmlReinitialisation({ ...contenu, cidLogo }),
    });
  } catch (e) {
    envoye = false;
    console.error("Mot de passe oublié : e-mail non envoyé.", e instanceof Error ? e.message : e);
  }
  await journaliser(admin.id, "MOT_DE_PASSE_DEMANDE", email, { envoye });
}
