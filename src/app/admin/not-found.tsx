import Link from "next/link";

import { Scene404 } from "@/components/introuvable/Scene404";
import { styles } from "@/components/ui/styles";

/** 404 de l'administration : même animation que le site public, dans le cadre avec le menu. */
export default function IntrouvableAdmin() {
  return (
    <div className="page-404 relative flex min-h-[calc(100dvh-10rem)] flex-col items-center justify-center overflow-hidden rounded-2xl bg-black px-4 py-14 text-center text-white shadow-sm">
      <Scene404 taille="text-[7rem] sm:text-[9rem] lg:text-[14rem]" />
      <h2 className="relative mt-6 text-2xl font-extrabold tracking-tight md:text-3xl">
        <span className="sr-only">Erreur 404 : </span>Cette page n&apos;existe pas
      </h2>
      <p className="relative mt-3 max-w-md text-sm leading-relaxed text-white/60">
        L&apos;adresse est mal écrite, ou l&apos;élément a été supprimé. Choisissez un onglet dans le menu, ou revenez au Dashboard.
      </p>
      <Link href="/admin" className={`${styles.boutonPrincipal} relative mt-8`}>
        Aller au Dashboard
      </Link>
    </div>
  );
}
