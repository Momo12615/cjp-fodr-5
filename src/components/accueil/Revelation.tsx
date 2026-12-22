"use client";

import { useRef, type ReactNode } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

import { revelerParLots } from "./defilement";

/**
 * Révèle au défilement, par petits groupes, les éléments marqués `data-revele`
 * à l'intérieur de `children` (montée + fondu), et les efface quand ils quittent
 * l'écran (vers le haut ou vers le bas). Rien ne bouge si l'utilisateur a demandé
 * moins d'animations.
 */
export function Revelation({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        return revelerParLots(gsap.utils.toArray<HTMLElement>("[data-revele]"));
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
