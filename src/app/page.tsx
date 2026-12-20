import Link from "next/link";

import { BarreNavigation } from "@/components/public/BarreNavigation";
import { PiedDePage } from "@/components/public/PiedDePage";
import { styles } from "@/components/ui/styles";
import { apercuActive } from "@/lib/apercu";

/** Accueil provisoire : la liste des formations et l'inscription arrivent à l'étape 3. */
export default function Accueil() {
  return (
    <>
      <BarreNavigation />
      <main className="circuit-bg flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-[140px] text-center">
        <div className="relative z-[2] flex max-w-3xl flex-col items-center gap-6">
          <h1 className="text-[2.2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.5rem]">
            CERTIFICATS DE <span className="font-light italic text-primary">FORMATION</span>
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-black/50">
            Club des Jeunes Programmeurs · Université de Labé
          </p>
          <p className="max-w-xl text-base text-black/60">
            Inscrivez-vous aux formations du CJP et récupérez votre certificat en ligne. Les inscriptions ouvriront
            bientôt sur cette plateforme.
          </p>
          {apercuActive() && (
            <Link href="/apercu" className={styles.boutonPrincipal}>
              Tester le moteur de certificats
            </Link>
          )}
        </div>
      </main>
      <PiedDePage />
    </>
  );
}
