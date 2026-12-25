import type { Metadata } from "next";
import Link from "next/link";

import { Scene404 } from "@/components/introuvable/Scene404";

export const metadata: Metadata = { title: "Page introuvable" };

/**
 * Page 404 du site public. Envoyée avec chaque page par Next : la scène ne charge le moteur de
 * l'animation que lorsqu'elle s'affiche. Sans JavaScript, ou si l'appareil demande moins
 * d'animations, le « 404 » reste fixe (classes `intro-404` dans globals.css).
 */
export default function PageIntrouvable() {
  return (
    <main className="page-404 relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-black px-4 py-16 text-center text-white">
      <Scene404 taille="text-[8rem] sm:text-[13rem] md:text-[17rem]" />

      <h1 className="relative mt-6 text-[1.7rem] font-extrabold leading-tight tracking-tight md:text-[2.4rem]">
        <span className="sr-only">Erreur 404 : </span>Cette page n&apos;existe pas
      </h1>
      <p className="relative mt-3 max-w-md text-[15px] leading-relaxed text-white/60">
        L&apos;adresse est peut-être mal écrite, ou la page a été déplacée. Depuis l&apos;accueil, vous pouvez chercher un certificat
        ou voir les formations.
      </p>

      <div className="relative mt-9 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="btn-primary rounded-full px-8 py-3.5 text-[12px] font-black uppercase tracking-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/#formations"
          className="rounded-full border border-white/20 px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.2em] text-white hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          Voir les formations
        </Link>
      </div>
    </main>
  );
}
