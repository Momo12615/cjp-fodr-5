"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { empreinteJeton } from "@/lib/auth/jetons";
import { hacherMotDePasse, LONGUEUR_MIN_MOT_DE_PASSE } from "@/lib/auth/motDePasse";
import { ouvrirSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { jetonPlausible } from "@/lib/invitations";
import { journaliser } from "@/lib/journal";
import { adresseClient, autoriser } from "@/lib/limiteur";

export type EtatAcceptation = { erreurs?: Partial<Record<"nom" | "motDePasse" | "confirmation" | "general", string>>; nom?: string };

const INVALIDE = "Ce lien d'invitation n'est plus valable. Demandez-en un nouveau à l'administrateur.";

const schema = z
  .object({
    nom: z.string().trim().min(2, "Le nom est obligatoire.").max(80, "80 caractères au plus."),
    motDePasse: z
      .string()
      .min(LONGUEUR_MIN_MOT_DE_PASSE, `${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins.`)
      .max(200, "200 caractères au plus."),
    confirmation: z.string(),
  })
  .refine((d) => d.motDePasse === d.confirmation, { path: ["confirmation"], message: "Les deux mots de passe ne correspondent pas." });

export async function accepterInvitation(jeton: string, _: EtatAcceptation, formData: FormData): Promise<EtatAcceptation> {
  const nomSaisi = String(formData.get("nom") ?? "");
  const limite = autoriser(`invitation:${adresseClient(await headers())}`, 10, 15 * 60 * 1000);
  if (!limite.ok) return { erreurs: { general: "Trop de tentatives. Réessayez dans quelques minutes." }, nom: nomSaisi };
  if (!jetonPlausible(jeton)) return { erreurs: { general: INVALIDE } };

  const r = schema.safeParse({ nom: nomSaisi, motDePasse: formData.get("motDePasse"), confirmation: formData.get("confirmation") });
  if (!r.success) {
    const erreurs: EtatAcceptation["erreurs"] = {};
    for (const p of r.error.issues) erreurs[p.path[0] as "nom" | "motDePasse" | "confirmation"] ??= p.message;
    return { erreurs, nom: nomSaisi };
  }

  const hashMotDePasse = await hacherMotDePasse(r.data.motDePasse);
  const jetonHash = empreinteJeton(jeton);
  // Pas de transaction interactive (son démarrage expire quand la base distante est lente) :
  // l'invitation est « prise » par une seule mise à jour conditionnelle, atomique en base.
  // Deux envois simultanés : un seul obtient count = 1, l'autre est refusé.
  const prise = await prisma.invitation.updateMany({
    where: { jetonHash, accepteeLe: null, annuleeLe: null, expireLe: { gt: new Date() } },
    data: { accepteeLe: new Date() },
  });
  if (prise.count !== 1) return { erreurs: { general: INVALIDE } };

  const i = await prisma.invitation.findUnique({ where: { jetonHash }, select: { id: true, email: true, role: true } });
  if (!i) return { erreurs: { general: INVALIDE } };

  let admin: { id: string; email: string };
  try {
    admin = await prisma.admin.create({
      data: { email: i.email, nom: r.data.nom, role: i.role, hashMotDePasse },
      select: { id: true, email: true },
    });
  } catch (e) {
    // Adresse déjà prise par un compte : l'invitation n'a plus d'objet, elle reste close.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { erreurs: { general: "Un compte existe déjà avec cette adresse. Connectez-vous." } };
    }
    // Autre échec (base injoignable…) : l'invitation est rendue, le lien resservira.
    await prisma.invitation.update({ where: { id: i.id }, data: { accepteeLe: null } }).catch(() => undefined);
    return { erreurs: { general: "La création du compte a échoué. Réessayez dans un instant." }, nom: nomSaisi };
  }

  await journaliser(admin.id, "INVITATION_ACCEPTEE", admin.id, { email: admin.email });
  await ouvrirSession(admin.id);
  await prisma.admin.update({ where: { id: admin.id }, data: { derniereConnexion: new Date() } });
  redirect("/admin?bienvenue=1");
}
