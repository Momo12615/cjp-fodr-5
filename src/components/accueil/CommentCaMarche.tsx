"use client";

import { FileDown, QrCode, Search } from "lucide-react";
import { useRef } from "react";

import { gsap, SplitText, useGSAP } from "@/lib/gsap";

import { BASCULE, suivreHauteurPage } from "./defilement";

const ETAPES = [
  {
    icone: Search,
    titre: "Recherchez",
    texte: "Saisissez votre nom et prénom tels qu'inscrits à la formation, ou le code imprimé sur votre certificat.",
  },
  {
    icone: FileDown,
    titre: "Téléchargez",
    texte: "Le certificat officiel du CJP est généré à la demande, en PDF haute qualité, prêt à imprimer.",
  },
  {
    icone: QrCode,
    titre: "Faites vérifier",
    texte: "Chaque certificat porte un QR code unique : un recruteur le scanne et voit qu'il est authentique.",
  },
];

/** Section « Comment ça marche », révélée au défilement. */
export function CommentCaMarche() {
  const racine = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        suivreHauteurPage();
        // Sans masque : rien n'est rogné (italique), le texte peut rester découpé pour être rejoué.
        const titre = SplitText.create(".cm-titre", { type: "words" });
        gsap.from(titre.words, {
          autoAlpha: 0,
          yPercent: 60,
          duration: 1,
          stagger: 0.08,
          ease: "expo.out",
          scrollTrigger: { trigger: ".cm-titre", start: "top 85%", end: "bottom 8%", toggleActions: BASCULE },
        });
        gsap.from(".cm-carte", {
          y: 80,
          autoAlpha: 0,
          rotateY: -20,
          transformPerspective: 900,
          duration: 1.1,
          stagger: 0.15,
          ease: "expo.out",
          scrollTrigger: { trigger: ".cm-grille", start: "top 80%", end: "bottom 10%", toggleActions: BASCULE },
        });
        gsap.from(".cm-trait", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.6,
          ease: "power3.inOut",
          scrollTrigger: { trigger: ".cm-grille", start: "top 75%", end: "bottom 15%", toggleActions: BASCULE },
        });
        return () => titre.revert();
      });
    },
    { scope: racine },
  );

  return (
    <section ref={racine} id="comment" className="circuit-bg scroll-mt-20 px-4 py-16 md:py-20">
      <div className="relative z-[2] mx-auto max-w-6xl">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">En 3 étapes</p>
        <h2 className="cm-titre mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]">
          VOTRE CERTIFICAT, <span className="font-light italic text-primary">EN UN CLIC</span>
        </h2>

        <div className="cm-grille relative mt-16 grid gap-6 md:grid-cols-3">
          <div
            aria-hidden="true"
            className="cm-trait absolute left-[16%] right-[16%] top-[44px] hidden h-px bg-gradient-to-r from-primary via-primary/40 to-primary md:block"
          />
          {ETAPES.map(({ icone: Icone, titre, texte }, i) => (
            <article
              key={titre}
              className="cm-carte group relative rounded-2xl border border-black/5 bg-white p-8 text-center shadow-linkedin transition-shadow hover:shadow-[0_20px_60px_rgba(255,152,0,0.15)]"
            >
              <div className="relative mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-black text-primary transition-transform duration-500 group-hover:rotate-[360deg]">
                <Icone className="h-7 w-7" aria-hidden="true" />
                <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-black">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase tracking-wide text-black">{titre}</h3>
              <p className="mt-3 text-sm leading-relaxed text-black/60">{texte}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
