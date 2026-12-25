import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/Logo";

/** Page centrée avec le logo : mot de passe oublié et choix du nouveau. */
export function CadreCompte({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f3f4f6] font-outfit">
      <main className="flex flex-grow items-center justify-center p-4 py-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-8 text-center">
            <Link href="/" className="mx-auto mb-2 inline-block transition-transform hover:scale-105" aria-label="Accueil">
              <Logo hauteur={84} prioritaire />
            </Link>
            <h1 className="text-2xl font-black tracking-tight text-black">{titre}</h1>
          </div>
          {children}
          <p className="mt-6 text-center">
            <Link href="/connexion" className="text-[12px] font-bold text-black/50 hover:text-primary">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
