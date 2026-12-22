"use client";

import { useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

import { BASCULE, suivreHauteurPage } from "./defilement";

const COULEURS = ["#ff9800", "#ffc56b", "#3f3f46", "#a1a1aa", "#e4e4e7"];
const RAYON = 70;
const CIRCONFERENCE = 2 * Math.PI * RAYON;

/**
 * Anneau « Que deviennent nos anciens ? » : chaque part se dessine au défilement.
 * Les valeurs restent lisibles dans la légende (et pour les lecteurs d'écran).
 */
export function AnneauDevenir({ parts }: { parts: { libelle: string; pourcentage: number }[] }) {
  const racine = useRef<HTMLDivElement>(null);
  const principal = parts[0];

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      suivreHauteurPage();
      gsap.from(".anneau-part", {
        strokeDasharray: `0 ${CIRCONFERENCE}`,
        duration: 1.4,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: { trigger: racine.current, start: "top 80%", end: "bottom 10%", toggleActions: BASCULE },
      });
      gsap.from(".anneau-legende li", {
        autoAlpha: 0,
        x: 20,
        duration: 0.6,
        stagger: 0.08,
        ease: "expo.out",
        scrollTrigger: { trigger: racine.current, start: "top 80%", end: "bottom 10%", toggleActions: BASCULE },
      });
    },
    { scope: racine },
  );

  const segments = parts.map((p, i) => {
    const longueur = (p.pourcentage / 100) * CIRCONFERENCE;
    const avant = parts.slice(0, i).reduce((t, q) => t + (q.pourcentage / 100) * CIRCONFERENCE, 0);
    return { ...p, longueur, decalage: -avant, couleur: COULEURS[i % COULEURS.length] };
  });

  return (
    <div ref={racine} className="flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:justify-center">
      <div className="relative h-56 w-56 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="90" cy="90" r={RAYON} fill="none" stroke="#f4f4f5" strokeWidth="26" />
          {segments.map((s) => (
            <circle
              key={s.libelle}
              className="anneau-part"
              cx="90"
              cy="90"
              r={RAYON}
              fill="none"
              stroke={s.couleur}
              strokeWidth="26"
              strokeDasharray={`${s.longueur} ${CIRCONFERENCE}`}
              strokeDashoffset={s.decalage}
            />
          ))}
        </svg>
        {principal && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-4xl font-extrabold tracking-tight text-black">{principal.pourcentage} %</span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-black/50">{principal.libelle}</span>
          </div>
        )}
      </div>
      <ul className="anneau-legende flex w-full max-w-[260px] flex-col gap-2.5">
        {parts.map((p, i) => (
          <li key={p.libelle} className="flex items-center gap-3 text-sm">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={{ background: COULEURS[i % COULEURS.length] }} />
            <span className="flex-1 text-black/70">{p.libelle}</span>
            <span className="font-semibold tabular-nums text-black">{p.pourcentage} %</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
