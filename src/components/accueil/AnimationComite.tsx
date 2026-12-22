"use client";

import { useRef, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

import { apparitionEtDisparition } from "./defilement";

/**
 * Apparition et disparition de l'organigramme du comité, étage par étage, au défilement :
 * titre lettre à lettre, devise qui s'ouvre, puis pour chaque étage le tronc qui
 * descend, la barre qui s'étend depuis le centre, les tiges, et les cartes qui
 * surgissent du centre vers les côtés (étiquette, cercle avec éclat, nom). Quand un bloc
 * quitte l'écran, son animation est rejouée à l'envers : les cartes se replient vers le
 * centre, les cercles se referment, les traits se rétractent ; il se reconstruit au retour.
 * Rien ne bouge si l'utilisateur a demandé moins d'animations.
 */
export function AnimationComite({ children, className }: { children: ReactNode; className?: string }) {
  const racine = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(racine);

        // En-tête : surtitre, titre lettre à lettre, devise qui s'ouvre depuis le centre
        const titre = SplitText.create(q(".co-titre"), { type: "chars", mask: "chars" });
        const entete = gsap.timeline({ paused: true });
        entete
          .from(q(".co-surtitre"), { autoAlpha: 0, letterSpacing: "1em", duration: 1, ease: "expo.out" })
          .from(titre.chars, { yPercent: 115, duration: 0.9, stagger: 0.03, ease: "expo.out" }, "<0.15")
          .from(q(".co-devise-haut .co-devise-trait"), { scaleX: 0, duration: 0.8, ease: "power3.out" }, "-=0.5")
          .from(q(".co-devise-haut .co-devise-texte"), { autoAlpha: 0, scale: 0.85, duration: 0.6, ease: "back.out(2)" }, "<0.1");
        apparitionEtDisparition(entete, q(".co-titre")[0], "top 88%", "bottom 8%");

        // Étages de l'arbre
        for (const etage of gsap.utils.toArray<HTMLElement>(q(".co-etage"))) {
          const dans = gsap.utils.selector(etage);
          const cartes = dans(".co-carte");
          const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });

          if (dans(".co-tronc").length) tl.from(dans(".co-tronc"), { scaleY: 0, transformOrigin: "top center", duration: 0.45, ease: "power2.in" });
          if (dans(".co-barre").length) tl.from(dans(".co-barre"), { scaleX: 0, transformOrigin: "center", duration: 0.55, ease: "power3.out" });
          if (dans(".co-tige").length) tl.from(dans(".co-tige"), { scaleY: 0, transformOrigin: "top center", duration: 0.25, ease: "power2.out" }, "-=0.1");

          tl.from(cartes, { autoAlpha: 0, y: 46, scale: 0.88, duration: 0.9, stagger: { each: 0.09, from: "center" } }, "-=0.05")
            .from(dans(".co-etiquette"), { autoAlpha: 0, y: -16, duration: 0.6, stagger: { each: 0.09, from: "center" }, ease: "back.out(2.2)" }, "<0.15")
            .from(dans(".co-cercle"), { scale: 0, rotate: -120, duration: 0.8, stagger: { each: 0.09, from: "center" }, ease: "back.out(1.8)" }, "<0.05")
            // Éclat orange quand le cercle s'ouvre
            .fromTo(
              dans(".co-cercle"),
              { boxShadow: "0 0 0px 0px rgba(255,152,0,0)" },
              {
                boxShadow: "0 0 38px 8px rgba(255,152,0,0.55)",
                duration: 0.35,
                stagger: { each: 0.09, from: "center" },
                yoyo: true,
                repeat: 1,
                ease: "power2.out",
                clearProps: "boxShadow",
              },
              "<0.35",
            )
            .from(dans(".co-nom"), { autoAlpha: 0, y: 12, duration: 0.6, stagger: { each: 0.09, from: "center" } }, "<0.1");
          apparitionEtDisparition(tl, etage);
        }

        // Valeurs, puis devise finale
        const fin = gsap.timeline({ paused: true });
        fin
          .from(q(".co-valeur"), { autoAlpha: 0, x: -30, duration: 0.8, stagger: 0.12, ease: "expo.out" })
          .from(q(".co-valeur-icone"), { scale: 0, rotate: -90, duration: 0.7, stagger: 0.12, ease: "back.out(2)" }, "<0.1")
          .from(q(".co-devise-bas .co-devise-trait"), { scaleX: 0, duration: 0.8, ease: "power3.out" }, "-=0.3")
          .from(q(".co-devise-bas .co-devise-texte"), { autoAlpha: 0, scale: 0.85, duration: 0.6, ease: "back.out(2)" }, "<0.1");
        apparitionEtDisparition(fin, q(".co-valeurs")[0] ?? q(".co-devise-bas")[0], "top 90%", "bottom 5%");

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
