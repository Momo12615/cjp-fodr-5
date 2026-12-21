import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { inscriptionsOuvertes } from "@/lib/accueil";

/**
 * « S'inscrire », affiché seulement quand au moins une formation est ouverte aux
 * inscriptions (réglage de l'administration). Mène au formulaire d'inscription.
 */
export async function BoutonInscription({ variante = "heros" }: { variante?: "heros" | "navigation" }) {
  if (!(await inscriptionsOuvertes())) return null;
  if (variante === "navigation") {
    return (
      <Link
        href="/inscription"
        className="hidden whitespace-nowrap rounded-full border border-primary px-5 py-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-black sm:inline-block"
      >
        S&apos;inscrire
      </Link>
    );
  }
  return (
    <Link
      href="/inscription"
      className="inline-flex items-center gap-3 rounded-full border border-primary/60 bg-primary/10 py-2 pl-5 pr-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-black"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
      </span>
      Inscriptions ouvertes · S&apos;inscrire
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-primary">
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
