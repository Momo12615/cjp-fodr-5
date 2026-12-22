import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { LinkIcon } from "lucide-react";

import { Logo } from "@/components/Logo";
import { empreinteJeton } from "@/lib/auth/jetons";
import { prisma } from "@/lib/db";
import { jetonPlausible, ROLES_ADMIN, statutInvitation } from "@/lib/invitations";

import { FormulaireAcceptation } from "./FormulaireAcceptation";

export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false } };
export const instant = false;

async function chercher(jeton: string) {
  if (!jetonPlausible(jeton)) return null;
  await connection();
  const i = await prisma.invitation.findUnique({
    where: { jetonHash: empreinteJeton(jeton) },
    select: { email: true, nom: true, role: true, expireLe: true, accepteeLe: true, annuleeLe: true, invitePar: { select: { nom: true } } },
  });
  if (!i || statutInvitation(i, new Date()) !== "en_attente") return null;
  return i;
}

export default async function PageInvitation({ params }: PageProps<"/invitation/[jeton]">) {
  const { jeton } = await params;
  const invitation = await chercher(jeton);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f3f4f6] font-outfit">
      <main className="flex flex-grow items-center justify-center p-4 py-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-8 text-center">
            <Link href="/" className="mx-auto mb-2 inline-block transition-transform hover:scale-105" aria-label="Accueil">
              <Logo hauteur={84} prioritaire />
            </Link>
            <h1 className="text-2xl font-black tracking-tight text-black">Espace Administration</h1>
          </div>

          {invitation ? (
            <>
              <p className="mb-5 text-center text-sm leading-relaxed text-black/60">
                {invitation.invitePar ? (
                  <>
                    <strong className="text-black">{invitation.invitePar.nom}</strong> vous invite
                  </>
                ) : (
                  "Vous êtes invité·e"
                )}{" "}
                avec le rôle <strong className="text-primary">{ROLES_ADMIN[invitation.role].nom}</strong>. Choisissez votre mot de passe
                pour créer votre compte.
              </p>
              <FormulaireAcceptation jeton={jeton} email={invitation.email} nom={invitation.nom} />
            </>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
                <LinkIcon size={24} />
              </span>
              <p className="mt-4 font-extrabold text-black">Lien d&apos;invitation invalide</p>
              <p className="mt-2 text-sm leading-relaxed text-black/55">
                Ce lien a expiré, a déjà servi ou a été annulé. Demandez une nouvelle invitation à l&apos;administrateur qui vous l&apos;a
                envoyée.
              </p>
              <Link href="/connexion" className="mt-6 inline-block text-[12px] font-bold text-primary hover:underline">
                J&apos;ai déjà un compte : me connecter
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
