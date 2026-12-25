import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Logo } from "@/components/Logo";
import { obtenirAdmin } from "@/lib/auth/dal";

import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion", robots: { index: false, follow: false } };
export const instant = false;

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  if (await obtenirAdmin()) redirect("/admin");
  const { suite, change } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f3f4f6] font-outfit">
      <main className="flex flex-grow items-center justify-center p-4">
        <div className="w-full max-w-[400px]">
          <div className="mb-10 text-center">
            <Link href="/" className="mx-auto mb-2 inline-block transition-transform hover:scale-105" aria-label="Accueil">
              <Logo hauteur={84} prioritaire />
            </Link>
            <h1 className="text-2xl font-black tracking-tight text-black">Espace Administration</h1>
          </div>
          {change === "1" && (
            <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-center text-sm font-semibold text-green-800">
              Mot de passe changé. Connectez-vous avec le nouveau.
            </p>
          )}
          <FormulaireConnexion suite={typeof suite === "string" ? suite : undefined} />
        </div>
      </main>
    </div>
  );
}
