import Link from "next/link";

import { apercuActive } from "@/lib/apercu";

/** Page d'accueil provisoire : la liste des formations et l'inscription arrivent à l'étape 3. */
export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">Certificats C.J.P</h1>
      <p className="text-zinc-600">
        Plateforme d’inscription aux formations et de délivrance des certificats. En construction.
      </p>
      {apercuActive() && (
        <Link href="/apercu" className="w-fit rounded bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700">
          Tester le moteur de certificats
        </Link>
      )}
    </main>
  );
}
