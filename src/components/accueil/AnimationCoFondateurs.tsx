"use client";

import { useRef, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

import { apparitionEtDisparition } from "./defilement";

/** Décalage entre deux cartes d'une même ligne (s). */
const DECALAGE_COLONNE = 0.18;

/**
 * Apparition et disparition de « Nos co-fondateurs » au défilement :
 * - en-tête : deux traits orange qui s'étirent, titre mot à mot qui monte, phrase d'intro ;
 * - chaque portrait, de gauche à droite sur sa ligne : le cadre s'ouvre en diagonale, la photo
 *   (ou le cercle des initiales) se met en place, la barre orange monte le long du bord, le
 *   numéro glisse, puis le nom, le rôle qui s'espace, le parcours et la présentation.
 * Quand une carte quitte l'écran, son animation est rejouée à l'envers (accélérée) ; elle se
 * rejoue au retour. Rien ne bouge si l'utilisateur a demandé moins d'animations.
 */
export function AnimationCoFondateurs({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(racine);

        const titre = SplitText.create(q(".cf-titre"), { type: "words", mask: "words" });
        // Marge pour que l'italique (« co-fondateurs ») ne soit pas rogné par le masque.
        gsap.set(titre.masks, { paddingRight: "0.12em", marginRight: "-0.12em" });
        const entete = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        entete
          .from(q(".cf-surtitre-trait"), { scaleX: 0, duration: 0.8 })
          .from(q(".cf-surtitre"), { autoAlpha: 0, duration: 0.6 }, "<")
          .from(titre.words, { yPercent: 120, rotate: 4, duration: 1, stagger: 0.12 }, "<0.1")
          .from(q(".cf-intro"), { autoAlpha: 0, y: 16, duration: 0.8 }, "<0.35");
        apparitionEtDisparition(entete, q(".cf-titre")[0], "top 88%", "bottom 8%");

        const cartes = gsap.utils.toArray<HTMLElement>(q(".cf-carte"));
        const rangs = new Map<number, number>();
        for (const carte of cartes) {
          const haut = Math.round(carte.offsetTop);
          const rang = rangs.get(haut) ?? 0;
          rangs.set(haut, rang + 1);
          const dans = gsap.utils.selector(carte);
          const debut = rang * DECALAGE_COLONNE;
          const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });

          tl.fromTo(
            dans(".cf-cadre"),
            { clipPath: "polygon(0% 100%, 0% 100%, 0% 100%, 0% 100%)" },
            { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", duration: 1.2, ease: "expo.inOut" },
            debut,
          );
          if (dans(".cf-photo").length) tl.from(dans(".cf-photo"), { scale: 1.3, duration: 1.5 }, debut + 0.2);
          if (dans(".cf-initiales").length) {
            tl.from(dans(".cf-initiales"), { scale: 0.2, autoAlpha: 0, rotate: 90, duration: 1, ease: "back.out(1.6)" }, debut + 0.5);
          }
          tl.from(dans(".cf-barre"), { scaleY: 0, duration: 0.9, ease: "power3.inOut" }, debut + 0.6)
            .from(dans(".cf-numero"), { xPercent: -60, autoAlpha: 0, duration: 0.9 }, "<0.1")
            .from(dans(".cf-nom"), { yPercent: 110, duration: 0.8 }, "<0.15")
            .from(dans(".cf-role"), { autoAlpha: 0, letterSpacing: "0.6em", duration: 0.9 }, "<0.1");
          if (dans(".cf-parcours").length) tl.from(dans(".cf-parcours"), { autoAlpha: 0, x: -14, duration: 0.7 }, "<0.15");
          if (dans(".cf-bio").length) tl.from(dans(".cf-bio"), { autoAlpha: 0, y: 12, duration: 0.7, ease: "power2.out" }, "<0.12");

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
