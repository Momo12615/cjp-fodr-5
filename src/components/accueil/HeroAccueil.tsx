"use client";

import { ChevronDown, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import type { Edition } from "@/lib/regles-editions";
import { legendePortrait } from "@/lib/site";

import type { IdForme } from "./particules/formes";
import { PuceEvenement } from "./PuceEvenement";
import { RechercheCertificat } from "./RechercheCertificat";

// Three.js (≈ 150 ko compressés) est chargé à part : la page est utilisable avant,
// un « CJP » lumineux en CSS occupe la place en attendant.
const ParticulesTexte = dynamic(() => import("./ParticulesTexte").then((m) => m.ParticulesTexte), { ssr: false });

// Préférence « animation en pause », gardée dans le navigateur.
const CLE_PAUSE = "cjp-animation-pause";
const abonnesPause = new Set<() => void>();
function lirePause(): boolean {
  try {
    return localStorage.getItem(CLE_PAUSE) === "1";
  } catch {
    return false;
  }
}
function ecrirePause(valeur: boolean) {
  try {
    localStorage.setItem(CLE_PAUSE, valeur ? "1" : "0");
  } catch {
    /* navigation privée stricte : la préférence ne sera pas gardée */
  }
  abonnesPause.forEach((f) => f());
}
function abonnerPause(f: () => void) {
  abonnesPause.add(f);
  return () => {
    abonnesPause.delete(f);
  };
}

const LEGENDES: Partial<Record<IdForme, string>> = {
  cjp: "Club des Jeunes Programmeurs",
  logo: "Université de Labé",
  succes: "Certificat trouvé !",
};
/** Légende des formes sans légende propre (portraits sans nom renseigné dans src/lib/site.ts). */
const LEGENDE_PAR_DEFAUT = "Club des Jeunes Programmeurs";

function texteLegende(forme: IdForme, forum: { code: string; lieu: string }): string {
  if (forme === "fodr") return `${forum.code} · ${forum.lieu}`;
  const portrait = /^photo-(\d+)$/.exec(forme);
  if (portrait) return legendePortrait(Number(portrait[1])) ?? LEGENDE_PAR_DEFAUT;
  return LEGENDES[forme] ?? LEGENDE_PAR_DEFAUT;
}
const CLE_INTRO = "cjp-intro-vue";

/**
 * Héros de l'accueil : écran d'ouverture façon site CJP, texte CJP / code de l'édition en
 * particules (Three.js), titres animés (SplitText, ScrambleText) et recherche de certificat.
 */
export function HeroAccueil({
  forum,
  statistiques,
  inscription,
}: {
  forum: Pick<Edition, "code" | "debut" | "fin" | "lieu">;
  statistiques?: ReactNode;
  inscription?: ReactNode;
}) {
  const racine = useRef<HTMLElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const legende = useRef<HTMLSpanElement>(null);
  const [sansWebgl, setSansWebgl] = useState(false);
  // Les particules attendent la fin de l'écran d'ouverture pour se former.
  const [particulesActives, setParticulesActives] = useState(false);
  const [particulesPretes, setParticulesPretes] = useState(false);
  const enPause = useSyncExternalStore(abonnerPause, lirePause, () => false);

  // Légende brouillée à chaque changement de forme.
  const changerEtat = useCallback((etat: IdForme) => {
    if (!legende.current) return;
    gsap.to(legende.current, {
      duration: 1.1,
      scrambleText: { text: texteLegende(etat, forum), chars: "01<>/{}#$%CJPFODR", speed: 0.6, revealDelay: 0.25 },
      ease: "none",
    });
  }, [forum]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const dejaVue = sessionStorage.getItem(CLE_INTRO) === "1";
        sessionStorage.setItem(CLE_INTRO, "1");

        const titre = SplitText.create(".hero-titre", { type: "words,chars", mask: "chars" });
        const sousTitre = SplitText.create(".hero-sous-titre", { type: "lines", mask: "lines" });

        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        // Une fois révélés, les textes découpés reprennent leur forme d'origine
        // (les masques rogneraient l'italique).
        const restaurer = () => {
          titre.revert();
          sousTitre.revert();
        };

        // Écran d'ouverture (une fois par session), repris du préchargeur du site CJP.
        if (!dejaVue) {
          gsap.set(".intro", { autoAlpha: 1 });
          tl.from(".intro-ligne span", { yPercent: 110, duration: 0.9, stagger: 0.12 })
            .fromTo(
              ".intro-boite",
              { scaleX: 0 },
              { scaleX: 1, duration: 0.6, ease: "power4.inOut", transformOrigin: "left center" },
              "-=0.3",
            )
            .to(".intro-ligne", { autoAlpha: 0, duration: 0.01 })
            .set(".intro-boite", { transformOrigin: "right center" })
            .to(".intro-boite", { scaleX: 0, duration: 0.55, ease: "power4.inOut" })
            .to(".intro", { yPercent: -100, duration: 0.9, ease: "power4.inOut" }, "-=0.15")
            .call(() => setParticulesActives(true), [], "<0.2")
            .set(".intro", { display: "none" });
        } else {
          gsap.set(".intro", { display: "none" });
          setParticulesActives(true);
        }

        tl.from(".hero-kicker", { autoAlpha: 0, y: 20, duration: 0.8 }, dejaVue ? 0.2 : "-=0.5")
          .from(
            titre.chars,
            { yPercent: 120, rotate: 8, duration: 1.1, stagger: { each: 0.025, from: "start" } },
            "<0.1",
          )
          .from(sousTitre.lines, { yPercent: 100, duration: 0.9, stagger: 0.1 }, "<0.4")
          .from(".hero-recherche", { autoAlpha: 0, y: 40, scale: 0.96, duration: 1 }, "<0.2")
          .from(".hero-stat", { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1 }, "<0.3")
          .from(".hero-defiler", { autoAlpha: 0, duration: 1 }, "<0.4")
          .call(restaurer);

        // Lueur orange qui respire derrière le texte en particules.
        gsap.to(".hero-lueur", { scale: 1.15, opacity: 0.9, duration: 3.5, repeat: -1, yoyo: true, ease: "sine.inOut" });

        // Disparition au défilement : le contenu monte, rétrécit un peu et s'efface à mesure
        // que la page descend ; il revient de la même façon quand on remonte (lié au défilement).
        gsap.to(".hero-contenu", {
          opacity: 0,
          y: -90,
          scale: 0.96,
          ease: "none",
          scrollTrigger: { trigger: racine.current, start: "top top", end: "bottom top", scrub: 0.6 },
        });

        return restaurer;
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(".intro", { display: "none" });
        setParticulesActives(true);
      });
    },
    { scope: racine },
  );

  return (
    <section ref={racine} className="relative overflow-hidden bg-black pt-[80px] text-white">
      {/* Écran d'ouverture */}
      <div
        className="intro invisible fixed inset-0 z-[200] flex items-center justify-center bg-black"
        aria-hidden="true"
        data-sans-onde
      >
        <div className="relative px-6 text-[2.2rem] font-light leading-[1.05] md:text-[4.5rem]">
          <p className="intro-ligne overflow-hidden pb-[0.12em]">
            <span className="block">Bienvenue</span>
          </p>
          <p className="intro-ligne overflow-hidden pb-[0.12em]">
            <span className="block">
              au <strong className="font-semibold text-primary">Club des jeunes</strong>
            </span>
          </p>
          <p className="intro-ligne overflow-hidden pb-[0.12em]">
            <span className="block">Programmeurs</span>
          </p>
          <span className="intro-boite absolute inset-0 scale-x-0 bg-primary" />
        </div>
      </div>

      {/* Décor */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="hero-grille absolute inset-0 opacity-40" />
        <div className="hero-lueur absolute left-1/2 top-[30%] h-[60vh] w-[80vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.22),transparent)] opacity-60" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black" />
      </div>

      {sansWebgl ? null : (
        <ParticulesTexte
          zone={zone}
          codeEdition={forum.code}
          actif={particulesActives}
          enPause={enPause}
          onEtat={changerEtat}
          onEchec={() => setSansWebgl(true)}
          onPret={() => setParticulesPretes(true)}
        />
      )}

      {!sansWebgl && (
        <button
          type="button"
          onClick={() => ecrirePause(!enPause)}
          aria-pressed={enPause}
          data-sans-onde
          className="absolute bottom-6 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/70 backdrop-blur hover:border-primary hover:text-primary md:right-8"
          title={enPause ? "Relancer l'animation" : "Mettre l'animation en pause"}
        >
          {enPause ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          <span className="sr-only">{enPause ? "Relancer l'animation" : "Mettre l'animation en pause"}</span>
        </button>
      )}

      <div className="hero-contenu relative z-10 mx-auto flex min-h-[calc(100svh-80px)] max-w-6xl flex-col items-center px-4 pb-20 pt-8 text-center md:pt-10">
        <p className="hero-kicker flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50 md:text-[11px] md:tracking-[0.4em]">
          <span className="h-px w-6 shrink-0 bg-primary md:w-8" aria-hidden="true" />
          <span ref={legende}>
            {LEGENDES.cjp}
          </span>
          <span className="h-px w-6 shrink-0 bg-primary md:w-8" aria-hidden="true" />
        </p>

        {/* Emplacement du texte en particules */}
        <div ref={zone} className="relative my-2 h-[24vh] min-h-[150px] w-full max-w-4xl md:h-[32vh] md:min-h-[220px]">
          <h2 className="sr-only">CJP · {forum.code}</h2>
          {/* Sans WebGL, ou en attendant Three.js : un CJP lumineux en CSS */}
          <p
            aria-hidden="true"
            className={`cjp-attente pointer-events-none absolute inset-0 flex items-center justify-center text-[24vw] font-extrabold leading-none tracking-tighter text-primary transition-opacity duration-1000 md:text-[13rem] ${
              particulesPretes && !sansWebgl ? "opacity-0" : "opacity-100"
            }`}
          >
            CJP
          </p>
        </div>

        <h1 className="hero-titre text-[2.3rem] font-medium leading-[1.05] tracking-tight text-white/90 md:text-[4.6rem]">
          Retrouvez votre <span className="font-light italic text-primary">certificat</span>
        </h1>
        <p className="hero-sous-titre mt-4 max-w-2xl text-base font-light text-white/60 md:text-lg">
          Tapez votre nom tel qu&apos;il figure sur la liste de présence, votre numéro de téléphone complet, ou le
          code imprimé sous le QR code. Le PDF officiel est généré à la demande, vérifiable en ligne.
        </p>

        <div className="hero-recherche mt-9 flex w-full justify-center">
          <RechercheCertificat />
        </div>

        <div className="hero-stat mt-8 flex flex-col items-center gap-4">
          <PuceEvenement forum={forum} />
          {inscription}
        </div>

        {statistiques && <div className="hero-stat mt-12 flex flex-wrap justify-center gap-x-8 gap-y-6 md:gap-x-12">{statistiques}</div>}

        <a
          href="#comment"
          className="hero-defiler mt-auto flex flex-col items-center gap-1 pt-12 text-[10px] uppercase tracking-[0.4em] text-white/40 hover:text-primary"
        >
          Comment ça marche
          <ChevronDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
