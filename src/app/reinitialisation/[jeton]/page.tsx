import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { LinkIcon } from "lucide-react";

import { CadreCompte } from "@/components/auth/CadreCompte";
import { empreinteJeton } from "@/lib/auth/jetons";
import { prisma } from "@/lib/db";
import { jetonPlausible } from "@/lib/invitations";
import { lienUtilisable } from "@/lib/reinitialisation";

import { FormulaireNouveauMotDePasse } from "./FormulaireNouveauMotDePasse";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  robots: { index: false, follow: false },
  // Le lien est secret : il ne doit pas partir dans l'en-tête Referer.
  referrer: "no-referrer",
};
export const instant = false;

async function chercher(jeton: string) {
  if (!jetonPlausible(jeton)) return null;
  await connection();
  const r = await prisma.reinitialisation.findUnique({
    where: { jetonHash: empreinteJeton(jeton) },
    select: { expireLe: true, utiliseLe: true, admin: { select: { email: true, actif: true } } },
  });
  return r && r.admin.actif && lienUtilisable(r, new Date()) ? r.admin : null;
}

export default async function PageReinitialisation({ params }: PageProps<"/reinitialisation/[jeton]">) {
  const { jeton } = await params;
  const admin = await chercher(jeton);

  return (
    <CadreCompte titre="Nouveau mot de passe">
      {admin ? (
        <FormulaireNouveauMotDePasse jeton={jeton} email={admin.email} />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
            <LinkIcon size={24} />
          </span>
          <p className="mt-4 font-extrabold text-black">Ce lien n&apos;est plus valable</p>
          <p className="mt-2 text-sm leading-relaxed text-black/55">Il a expiré ou a déjà servi.</p>
          <Link href="/mot-de-passe-oublie" className="mt-6 inline-block text-[12px] font-bold text-primary hover:underline">
            Demander un nouveau lien
          </Link>
        </div>
      )}
    </CadreCompte>
  );
}
