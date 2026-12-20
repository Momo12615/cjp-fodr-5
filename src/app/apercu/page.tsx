import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { apercuActive } from "@/lib/apercu";

import FormulaireApercu from "./FormulaireApercu";

export const metadata: Metadata = { title: "Aperçu du certificat" };

export default function PageApercu() {
  if (!apercuActive()) notFound();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
      <header>
        <h1 className="text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black">APERÇU DU <span className="font-light italic text-primary">CERTIFICAT</span></h1>
        <p className="mt-2 text-sm text-black/50">
          Outil de développement (désactivé en production) : saisissez des valeurs pour voir le rendu,
          notamment avec des noms ou des intitulés très longs.
        </p>
      </header>
      <FormulaireApercu />
    </main>
  );
}
