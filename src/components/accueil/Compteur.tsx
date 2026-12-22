"use client";

import { useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

import { BASCULE, suivreHauteurPage } from "./defilement";

/** Chiffre clé qui défile de 0 à `valeur` quand il apparaît à l'écran (`clair` : sur fond clair). */
export function Compteur({
  valeur,
  libelle,
  prefixe = "",
  suffixe = "",
  clair = false,
  grand = false,
}: {
  valeur: number;
  libelle: string;
  prefixe?: string;
  suffixe?: string;
  clair?: boolean;
  grand?: boolean;
}) {
  const racine = useRef<HTMLDivElement>(null);
  const nombre = useRef<HTMLSpanElement>(null);
  const format = new Intl.NumberFormat("fr-FR");

  useGSAP(
    () => {
      const el = nombre.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      suivreHauteurPage();
      const compte = { v: 0 };
      gsap.to(compte, {
        v: valeur,
        duration: 2.2,
        delay: 0.4,
        ease: "power3.out",
        // Compte à l'entrée, redescend à zéro à la sortie, recompte au retour
        scrollTrigger: { trigger: el, start: "top 95%", end: "bottom 5%", toggleActions: BASCULE },
        onUpdate: () => {
          el.textContent = prefixe + format.format(Math.round(compte.v)) + suffixe;
        },
      });
    },
    { scope: racine, dependencies: [valeur, prefixe, suffixe] },
  );

  return (
    <div ref={racine} className="flex flex-col items-center">
      <span
        ref={nombre}
        className={`font-semibold tabular-nums ${clair ? "text-black" : "text-white"} ${grand ? "text-5xl md:text-7xl" : "text-3xl md:text-4xl"}`}
      >
        {prefixe + format.format(valeur) + suffixe}
      </span>
      <span
        className={`mt-1 text-center text-[10px] font-semibold uppercase tracking-[0.3em] ${clair ? "text-black/50" : "text-white/40"}`}
      >
        {libelle}
      </span>
    </div>
  );
}
