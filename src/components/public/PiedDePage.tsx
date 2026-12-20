import { cacheLife } from "next/cache";

import { Logo } from "@/components/Logo";

/** Année courante, mise en cache (recalculée chaque jour) : la page reste prérendue. */
async function AnneeCourante() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

/** Pied de page public, d'après le Footer du site CJP. */
export function PiedDePage() {
  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-black py-4 font-outfit text-sm text-white">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-12">
        <div className="flex items-center gap-4 opacity-60 transition-opacity hover:opacity-100">
          <Logo hauteur={24} />
          <span className="text-xs font-bold uppercase tracking-widest">
            © <AnneeCourante /> Club des Jeunes Programmeurs
          </span>
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-white/40">Université de Labé</span>
      </div>
    </footer>
  );
}
