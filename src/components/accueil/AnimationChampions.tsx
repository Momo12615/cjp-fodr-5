"use client";

import { useRef, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

import { apparitionEtDisparition } from "./defilement";

/**
 * Apparition et disparition de « Nos champions » au défilement :
 * - en-tête : le trophée tombe et se balance, le titre monte lettre à lettre, le texte suit,
 *   puis les pastilles (résultat, dates, organisateurs) éclosent une à une ;
 * - chaque équipe : la carte noire entre de son côté (gauche pour la première, droite pour
 *   la seconde) en pivotant, le nom de l'équipe s'écrit lettre à lettre dans le désordre,
 *   les photos s'ouvrent en cercle depuis le visage, la pastille « Finaliste » tombe en
 *   tournant, nom et pseudo montent, et un reflet orange balaie la carte.
 * Quand un bloc quitte l'écran, son animation est rejouée à l'envers ; elle se rejoue au
 * retour. Rien ne bouge si l'utilisateur a demandé moins d'animations.
 */
export function AnimationChampions({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(racine);
        const decoupes: SplitText[] = [];

        // En-tête
        const titre = SplitText.create(q(".ch-titre"), { type: "chars", mask: "chars" });
        decoupes.push(titre);
        const entete = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        entete
          .from(q(".ch-trophee"), { y: -60, rotate: -45, scale: 0, duration: 1.1, ease: "elastic.out(1, 0.45)" })
          .from(q(".ch-surtitre-texte"), { autoAlpha: 0, letterSpacing: "1em", duration: 1 }, "<0.1")
          .from(titre.chars, { yPercent: 115, duration: 0.9, stagger: 0.035 }, "<0.15")
          .from(q(".ch-intro"), { autoAlpha: 0, y: 24, duration: 0.8 }, "-=0.55")
          .from(q(".ch-pastille"), { autoAlpha: 0, scale: 0.6, y: 14, duration: 0.6, stagger: 0.1, ease: "back.out(2.2)" }, "-=0.5");
        apparitionEtDisparition(entete, q(".ch-titre")[0], "top 88%", "bottom 8%");

        // Équipes
        gsap.utils.toArray<HTMLElement>(q(".ch-equipe")).forEach((equipe, i) => {
          const dans = gsap.utils.selector(equipe);
          const sens = i % 2 === 0 ? -1 : 1;
          const nom = SplitText.create(dans(".ch-nom-equipe"), { type: "chars" });
          decoupes.push(nom);
          const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });

          tl.from(equipe, {
            autoAlpha: 0,
            xPercent: 22 * sens,
            rotateY: -16 * sens,
            transformPerspective: 1400,
            duration: 1.1,
          })
            .from(dans(".ch-libelle"), { autoAlpha: 0, x: -20, duration: 0.6 }, "-=0.6")
            .from(nom.chars, { autoAlpha: 0, yPercent: 80, rotate: 12, duration: 0.5, stagger: { each: 0.05, from: "random" }, ease: "back.out(2)" }, "<")
            .fromTo(
              dans(".ch-cadre"),
              { clipPath: "circle(0% at 50% 35%)" },
              { clipPath: "circle(80% at 50% 35%)", duration: 1.1, stagger: 0.18, ease: "power3.inOut" },
              "-=0.35",
            )
            .from(dans(".ch-photo"), { scale: 1.3, duration: 1.4, stagger: 0.18 }, "<")
            .from(dans(".ch-badge"), { autoAlpha: 0, y: -40, rotate: -25, scale: 0.4, duration: 0.7, stagger: 0.18, ease: "back.out(2.4)" }, "-=0.7")
            .from(dans(".ch-identite"), { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.12 }, "<0.1")
            // Le reflet part caché à gauche (translate CSS de -150 %) ; GSAP ajoute son déplacement par-dessus.
            .fromTo(dans(".ch-reflet"), { xPercent: 0 }, { xPercent: 600, duration: 1.1, ease: "power2.inOut" }, "-=0.4");

          apparitionEtDisparition(tl, equipe, "top 85%", "bottom 10%");
        });

        return () => decoupes.forEach((d) => d.revert());
      });
    },
    { scope: racine },
  );

  return (
    <div ref={racine} className={className}>
      {children}
    </div>
  );
}
