"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";

import { gsap, useGSAP } from "@/lib/gsap";
import { titreParcours, type EtapeParcours } from "@/lib/regles-parcours";

import { Compteur } from "./Compteur";
import { Revelation } from "./Revelation";

/**
 * Frise des éditions passées, depuis 2023 : elle s'allonge seule (src/lib/parcours.ts). Un onglet par édition, avec le
 * thème, les chiffres, une citation et trois photos ; la frise se remplit jusqu'à
 * l'année choisie. Flèches gauche/droite pour changer d'année au clavier.
 */
export function SectionParcours({ etapes }: { etapes: EtapeParcours[] }) {
  const [choix, setActif] = useState(etapes.length - 1);
  const actif = Math.min(choix, etapes.length - 1); // une édition a pu être supprimée entre-temps
  const racine = useRef<HTMLElement>(null);
  const onglets = useRef<(HTMLButtonElement | null)[]>([]);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        ".parcours-texte > *",
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.07, ease: "expo.out", overwrite: true },
      );
      gsap.fromTo(
        ".parcours-photo",
        { autoAlpha: 0, scale: 1.06, clipPath: "inset(0 0 100% 0)" },
        { autoAlpha: 1, scale: 1, clipPath: "inset(0 0 0% 0)", duration: 1, stagger: 0.1, ease: "expo.out", overwrite: true },
      );
    },
    { scope: racine, dependencies: [actif] },
  );

  if (etapes.length === 0) return null;
  const e = etapes[actif];
  const progression = etapes.length > 1 ? (actif / (etapes.length - 1)) * 100 : 100;

  const clavier = (ev: KeyboardEvent) => {
    const pas = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!pas) return;
    ev.preventDefault();
    const suivant = (actif + pas + etapes.length) % etapes.length;
    setActif(suivant);
    onglets.current[suivant]?.focus();
  };

  return (
    <section ref={racine} id="parcours" className="relative scroll-mt-20 overflow-hidden bg-black px-4 py-16 text-white md:py-24">
      <div aria-hidden="true" className="hero-grille pointer-events-none absolute inset-0 opacity-20" />
      <Revelation className="relative mx-auto max-w-6xl">
        <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          Notre parcours
        </p>
        <h2
          data-revele
          className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter md:text-[3.2rem]"
        >
          <span className="uppercase">{titreParcours(etapes.length)}</span>, <span className="font-light italic text-primary">UNE PROMESSE TENUE</span>
        </h2>

        {/* Frise */}
        <div data-revele className="relative mx-auto mt-12 max-w-3xl">
          <div aria-hidden="true" className="absolute left-0 right-0 top-[7px] h-px bg-white/15" />
          <div
            aria-hidden="true"
            className="absolute left-0 top-[7px] h-px bg-primary transition-[width] duration-700 ease-out"
            style={{ width: `${progression}%` }}
          />
          <div role="tablist" aria-label="Éditions du forum" className="relative flex justify-between" onKeyDown={clavier}>
            {etapes.map((p, i) => {
              const choisi = i === actif;
              return (
                <button
                  key={p.code}
                  ref={(el) => {
                    onglets.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`parcours-onglet-${p.code}`}
                  aria-selected={choisi}
                  aria-controls="parcours-panneau"
                  tabIndex={choisi ? 0 : -1}
                  onClick={() => setActif(i)}
                  className="group flex flex-col items-center gap-3 focus:outline-none"
                >
                  <span
                    className={`h-[15px] w-[15px] rounded-full border-2 transition-all duration-500 group-focus-visible:ring-4 group-focus-visible:ring-primary/40 ${
                      i <= actif ? "border-primary bg-primary" : "border-white/30 bg-black group-hover:border-primary"
                    } ${choisi ? "scale-125 shadow-[0_0_20px_rgba(255,152,0,0.7)]" : ""}`}
                  />
                  <span
                    className={`text-sm font-semibold tabular-nums transition-colors md:text-base ${
                      choisi ? "text-primary" : "text-white/50 group-hover:text-white"
                    }`}
                  >
                    {p.annee}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panneau de l'année choisie */}
        <div
          id="parcours-panneau"
          role="tabpanel"
          aria-labelledby={`parcours-onglet-${e.code}`}
          className={`mt-14 grid items-center gap-10 ${e.photos.length > 0 ? "lg:grid-cols-[1fr_1.1fr]" : ""}`}
        >
          <div key={e.code} className="parcours-texte">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">{e.libelle}</p>
            <p className="mt-2 text-[4.5rem] font-extrabold leading-none tracking-tighter text-primary md:text-[6rem]">
              {e.annee}
            </p>
            <p className="mt-5 text-xl font-light italic leading-snug text-white/90 md:text-2xl">«&nbsp;{e.theme}&nbsp;»</p>
            <div className="mt-8 flex flex-wrap gap-x-12 gap-y-6">
              {e.chiffres.map((c) => (
                <div key={c.libelle} className="[&>div]:items-start">
                  <Compteur valeur={c.valeur} libelle={c.libelle} />
                </div>
              ))}
            </div>
            {e.citation && (
              <blockquote className="mt-8 border-l-2 border-primary pl-5">
                <p className="text-[15px] italic leading-relaxed text-white/70">{e.citation.texte}</p>
                {e.citation.auteur && (
                  <footer className="mt-2 text-[12px] font-semibold text-primary">— {e.citation.auteur}</footer>
                )}
              </blockquote>
            )}
          </div>

          <div key={`photos-${e.code}`} className="grid grid-cols-2 gap-3">
            {e.photos.map((ph, i) => (
              <figure
                key={ph.image}
                className={`parcours-photo overflow-hidden rounded-2xl bg-white/5 ${i === 0 ? "col-span-2 aspect-[16/9]" : "aspect-[4/3]"}`}
              >
                <Image
                  src={ph.image}
                  alt={ph.alt}
                  width={ph.largeur}
                  height={ph.hauteur}
                  // Photo envoyée depuis l'administration : déjà réduite, servie telle quelle
                  unoptimized={ph.image.startsWith("/api/")}
                  sizes={i === 0 ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 1024px) 280px, 50vw"}
                  className="h-full w-full object-cover transition duration-700 hover:scale-105"
                />
              </figure>
            ))}
          </div>
        </div>
      </Revelation>
    </section>
  );
}
