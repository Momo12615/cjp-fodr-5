"use client";

import { useRef, type ReactNode } from "react";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Révèle au défilement, par petits groupes, les éléments marqués `data-revele`
 * à l'intérieur de `children` (montée + fondu). Rien ne bouge si l'utilisateur a
 * demandé moins d'animations.
 */
export function Revelation({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const elements = gsap.utils.toArray<HTMLElement>("[data-revele]");
        gsap.set(elements, { autoAlpha: 0, y: 48 });
        ScrollTrigger.batch(elements, {
          start: "top 88%",
          once: true,
          onEnter: (lot) =>
            gsap.to(lot, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: "expo.out", overwrite: true }),
        });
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
