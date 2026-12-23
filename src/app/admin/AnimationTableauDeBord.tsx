"use client";

import { useRef, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

const nombre = new Intl.NumberFormat("fr-FR");

/**
 * Arrivée animée du tableau de bord, jouée une fois à l'ouverture :
 * - bandeau : il s'ouvre, la date s'espace, « Bonjour, … » monte mot à mot, le halo orange
 *   s'allume puis flotte doucement, les raccourcis apparaissent l'un après l'autre ;
 * - indicateurs : les cartes montent en cascade, l'icône pivote, les chiffres comptent depuis 0 ;
 * - blocs : ils montent à leur tour ; barres des certificats qui s'étirent, lignes des tableaux
 *   et des listes en cascade, fil du journal qui se déroule et pastilles qui éclosent.
 * La page reste masquée (data-anime="attente", voir globals.css) jusqu'à la mise en place,
 * pour éviter un flash du contenu final. Rien ne bouge si l'utilisateur a demandé moins
 * d'animations.
 */
export function AnimationTableauDeBord({ children }: { children: ReactNode }) {
  const racine = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(racine);
        const salut = SplitText.create(q(".td-salut"), { type: "words", mask: "words" });
        gsap.set(salut.masks, { paddingRight: "0.12em", marginRight: "-0.12em" }); // italique non rogné

        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        // Toujours des valeurs d'arrivée explicites (fromTo) : en développement, React lance
        // l'effet deux fois et les transitions CSS (cartes « transition-all ») font lire un état
        // encore en cours de retour ; un from() prendrait alors « invisible » pour l'état final.
        const visible = { autoAlpha: 1, x: 0, y: 0 };
        // Pas de transition CSS pendant l'entrée (elle ralentirait chaque image de GSAP).
        gsap.set(q(".td-kpi, .td-raccourci"), { transition: "none" });

        // Bandeau de bienvenue
        tl.fromTo(
          q(".td-bienvenue"),
          { clipPath: "inset(0% 50% 0% 50% round 1.5rem)" },
          { clipPath: "inset(0% 0% 0% 0% round 1.5rem)", duration: 1.1, ease: "expo.inOut", clearProps: "clipPath" },
        )
          .fromTo(q(".td-halo"), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, "<0.4")
          .fromTo(q(".td-date"), { autoAlpha: 0, letterSpacing: "0.8em" }, { autoAlpha: 1, letterSpacing: "0.3em", duration: 1, clearProps: "letterSpacing" }, "<")
          .fromTo(salut.words, { yPercent: 120 }, { yPercent: 0, duration: 0.9, stagger: 0.1 }, "<0.1")
          .fromTo(q(".td-sous-titre"), { autoAlpha: 0, y: 10 }, { ...visible, duration: 0.7 }, "<0.3")
          .fromTo(
            q(".td-raccourci"),
            { autoAlpha: 0, y: 16, scale: 0.9 },
            { ...visible, scale: 1, duration: 0.6, stagger: 0.08, ease: "back.out(1.8)", clearProps: "all" },
            "<0.1",
          );

        // Indicateurs
        tl.fromTo(q(".td-kpi"), { autoAlpha: 0, y: 30 }, { ...visible, duration: 0.8, stagger: 0.09, clearProps: "all" }, 0.55).fromTo(
          q(".td-kpi-icone"),
          { scale: 0, rotate: -120 },
          { scale: 1, rotate: 0, duration: 0.8, stagger: 0.09, ease: "back.out(2)", clearProps: "transform" },
          "<0.15",
        );
        const chiffres = q(".td-chiffre") as HTMLElement[];
        for (const [i, el] of chiffres.entries()) {
          const fin = Number(el.dataset.valeur) || 0;
          if (fin === 0) continue;
          const compteur = { v: 0 };
          el.textContent = "0"; // part de 0 dès l'affichage, pas de la valeur finale
          tl.to(
            compteur,
            {
              v: fin,
              duration: 1.4,
              ease: "power3.out",
              onUpdate: () => void (el.textContent = nombre.format(Math.round(compteur.v))),
            },
            0.7 + i * 0.09,
          );
        }

        // Blocs et leur contenu
        tl.fromTo(q(".td-bloc"), { autoAlpha: 0, y: 34 }, { ...visible, duration: 0.9, stagger: 0.1, clearProps: "all" }, 0.9)
          .fromTo(q(".td-barre"), { scaleX: 0 }, { scaleX: 1, duration: 1.1, stagger: 0.07, clearProps: "transform" }, 1.15)
          .fromTo(q(".td-ligne"), { autoAlpha: 0, x: -18 }, { ...visible, duration: 0.6, stagger: 0.05, clearProps: "all" }, 1.2)
          .fromTo(q(".td-fil"), { scaleY: 0 }, { scaleY: 1, duration: 1.2, ease: "power2.inOut", clearProps: "transform" }, 1.25)
          .fromTo(q(".td-evenement"), { autoAlpha: 0, x: 16 }, { ...visible, duration: 0.6, stagger: 0.07, clearProps: "all" }, 1.3)
          .fromTo(
            q(".td-evenement-icone"),
            { scale: 0 },
            { scale: 1, duration: 0.5, stagger: 0.07, ease: "back.out(2.4)", clearProps: "transform" },
            1.35,
          );

        // Halo qui respire ensuite, sans fin (créé ici pour être arrêté avec le reste)
        const flotte = gsap.to(q(".td-halo"), { x: -30, y: 18, scale: 1.12, duration: 6, ease: "sine.inOut", repeat: -1, yoyo: true, paused: true });
        tl.add(() => void flotte.play());

        return () => {
          salut.revert();
          // Chiffres remis à leur vraie valeur si l'animation est interrompue.
          for (const el of chiffres) el.textContent = nombre.format(Number(el.dataset.valeur) || 0);
        };
      });
      // Les états de départ sont posés : la page peut s'afficher.
      if (racine.current) racine.current.dataset.anime = "pret";
    },
    { scope: racine },
  );

  return (
    <div ref={racine} data-anime="attente" className="flex flex-col gap-6">
      {children}
    </div>
  );
}
