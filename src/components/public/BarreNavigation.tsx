import Link from "next/link";
import { Suspense } from "react";

import { BoutonInscription } from "@/components/accueil/BoutonInscription";
import { Logo } from "@/components/Logo";

/** Barre de navigation publique, d'après la Navbar du site CJP. */
export function BarreNavigation() {
  return (
    <nav className="fixed left-0 top-0 z-[100] flex h-[80px] w-full items-center border-b border-white/5 bg-black font-outfit shadow-[0_0_80px_rgba(0,0,0,0.5)]">
      <div className="container mx-auto flex h-full items-center justify-between px-4 md:px-12">
        <div className="flex flex-1 items-center">
          <Link href="/" aria-label="Accueil">
            <Logo hauteur={45} prioritaire />
          </Link>
        </div>

        <div className="flex flex-grow items-center justify-center">
          <span className="hidden text-[14px] font-semibold uppercase tracking-[0.4em] text-primary md:block">
            Certificats de formation
          </span>
        </div>

        <div className="flex flex-1 items-center justify-end gap-3">
          <Suspense fallback={null}>
            <BoutonInscription variante="navigation" />
          </Suspense>
          <Link
            href="/connexion"
            className="btn-primary whitespace-nowrap rounded-full px-7 py-2.5 text-[12px] font-semibold uppercase tracking-[0.2em] hover:brightness-110"
          >
            Espace admin
          </Link>
        </div>
      </div>
    </nav>
  );
}
