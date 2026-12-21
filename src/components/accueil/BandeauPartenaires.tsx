"use client";

import Image from "next/image";
import { useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

export type Partenaire = { nom: string; logo: string; url?: string; largeur: number; hauteur: number };

function Carte({ p, masque }: { p: Partenaire; masque?: boolean }) {
  const contenu = (
    <span className="flex h-28 w-48 items-center justify-center rounded-2xl border border-black/5 bg-white px-6 shadow-linkedin transition duration-500 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-[0_20px_50px_rgba(255,152,0,0.18)] md:h-32 md:w-56">
      <Image
        src={p.logo}
        alt={masque ? "" : p.nom}
        width={p.largeur}
        height={p.hauteur}
        sizes="224px"
        unoptimized // logo servi par /api/partenaires/[id]/logo, déjà léger
        className="max-h-16 w-auto object-contain grayscale transition duration-500 group-hover:grayscale-0 md:max-h-20"
      />
    </span>
  );
  return p.url ? (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block"
      tabIndex={masque ? -1 : undefined}
      title={p.nom}
    >
      {contenu}
    </a>
  ) : (
    <span className="group block" title={p.nom}>
      {contenu}
    </span>
  );
}

/**
 * Logos des partenaires en bandeau qui défile sans fin (ralentit au survol). Avec peu de
 * logos (ou « réduire les animations »), simple grille centrée.
 */
export function BandeauPartenaires({ partenaires }: { partenaires: Partenaire[] }) {
  const racine = useRef<HTMLDivElement>(null);
  const defile = partenaires.length >= 4;

  useGSAP(
    () => {
      const piste = racine.current?.querySelector<HTMLElement>(".piste");
      if (!piste) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // La piste contient deux fois la liste : on la décale d'une moitié, en boucle.
        const tween = gsap.to(piste, { xPercent: -50, duration: partenaires.length * 4, ease: "none", repeat: -1 });
        const ralentir = () => gsap.to(tween, { timeScale: 0.15, duration: 0.6 });
        const reprendre = () => gsap.to(tween, { timeScale: 1, duration: 0.6 });
        piste.addEventListener("pointerenter", ralentir);
        piste.addEventListener("pointerleave", reprendre);
        return () => {
          piste.removeEventListener("pointerenter", ralentir);
          piste.removeEventListener("pointerleave", reprendre);
        };
      });
    },
    { scope: racine, dependencies: [partenaires.length] },
  );

  if (!defile) {
    return (
      <ul className="mt-14 flex flex-wrap justify-center gap-6">
        {partenaires.map((p) => (
          <li key={p.logo}>
            <Carte p={p} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      ref={racine}
      className="relative mt-14 overflow-hidden py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <ul className="piste flex w-max gap-6 motion-reduce:flex-wrap motion-reduce:justify-center">
        {[...partenaires, ...partenaires].map((p, i) => {
          const masque = i >= partenaires.length;
          return (
            <li key={`${p.logo}-${i}`} aria-hidden={masque ? true : undefined} className={masque ? "motion-reduce:hidden" : ""}>
              <Carte p={p} masque={masque} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
