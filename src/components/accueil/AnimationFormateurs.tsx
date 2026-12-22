"use client";

import { useRef, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

import { apparitionEtDisparition } from "./defilement";

/** Décalage entre deux cartes d'une même ligne (s). */
const DECALAGE_COLONNE = 0.14;

/**
 * Apparition et disparition de « Nos formateurs » au défilement :
 * - en-tête : surtitre qui se resserre, titre lettre à lettre ;
 * - chaque carte, l'une après l'autre sur sa ligne : le cadre s'ouvre de bas en haut comme un
 *   rideau, la photo se met au point (zoom arrière), ou le cercle des initiales tourne en
 *   s'ouvrant avec un éclat orange ; un trait orange s'étire, puis le nom monte, la spécialité
 *   s'espace et la présentation apparaît.
 * Quand une carte quitte l'écran, son animation est rejouée à l'envers (accélérée) ; elle se
 * rejoue au retour. Rien ne bouge si l'utilisateur a demandé moins d'animations.
 */
export function AnimationFormateurs({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(racine);

        // En-tête
        const titre = SplitText.create(q(".fo-titre"), { type: "chars", mask: "chars" });
        const entete = gsap.timeline({ paused: true });
        entete
          .from(q(".fo-surtitre"), { autoAlpha: 0, letterSpacing: "1em", duration: 1, ease: "expo.out" })
          .from(titre.chars, { yPercent: 115, duration: 0.9, stagger: 0.035, ease: "expo.out" }, "<0.15");
        apparitionEtDisparition(entete, q(".fo-titre")[0], "top 88%", "bottom 8%");

        // Rang de chaque carte dans sa ligne (même hauteur à l'écran = même ligne) : les cartes
        // d'une ligne entrent ensemble, de gauche à droite.
        const cartes = gsap.utils.toArray<HTMLElement>(q(".fo-carte"));
        const rangs = new Map<number, number>();
        for (const carte of cartes) {
          const haut = Math.round(carte.offsetTop);
          const rang = rangs.get(haut) ?? 0;
          rangs.set(haut, rang + 1);
          const dans = gsap.utils.selector(carte);
          const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
          const debut = rang * DECALAGE_COLONNE;

          tl.fromTo(
            dans(".fo-cadre"),
            { clipPath: "inset(100% 0% 0% 0% round 1rem)" },
            { clipPath: "inset(0% 0% 0% 0% round 1rem)", duration: 1, ease: "expo.inOut" },
            debut,
          );
          if (dans(".fo-photo").length) {
            tl.from(dans(".fo-photo"), { scale: 1.35, yPercent: 8, duration: 1.3 }, debut + 0.15);
          }
          if (dans(".fo-initiales").length) {
            tl.from(dans(".fo-initiales"), { scale: 0, rotate: -140, duration: 0.9, ease: "back.out(1.8)" }, debut + 0.45).fromTo(
              dans(".fo-initiales"),
              { boxShadow: "0 0 0px 0px rgba(255,152,0,0)" },
              { boxShadow: "0 0 40px 10px rgba(255,152,0,0.5)", duration: 0.35, yoyo: true, repeat: 1, ease: "power2.out" },
              "<0.45",
            );
          }
          tl.from(dans(".fo-trait"), { scaleX: 0, duration: 0.7, ease: "power3.out" }, debut + 0.7)
            .from(dans(".fo-nom"), { yPercent: 110, duration: 0.8 }, "<0.05")
            .from(dans(".fo-specialite"), { autoAlpha: 0, letterSpacing: "0.5em", duration: 0.9 }, "<0.12");
          if (dans(".fo-bio").length) tl.from(dans(".fo-bio"), { autoAlpha: 0, y: 14, duration: 0.7, ease: "power2.out" }, "<0.15");

          apparitionEtDisparition(tl, carte, "top 90%", "bottom 6%");
        }

        return () => titre.revert();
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
