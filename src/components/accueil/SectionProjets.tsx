import { Award, Quote } from "lucide-react";

import { PROJETS_ETUDIANTS, TEMOIGNAGE_ALUMNI } from "@/lib/site";

import { Revelation } from "./Revelation";

/** Projets étudiants du forum 2026 et témoignage d'un ancien (CJP Magazine). */
export function SectionProjets() {
  if (PROJETS_ETUDIANTS.length === 0 && !TEMOIGNAGE_ALUMNI.citation) return null;
  return (
    <section id="projets" className="circuit-bg scroll-mt-20 px-4 py-16 md:py-20">
      <Revelation className="relative z-[2] mx-auto max-w-6xl">
        {PROJETS_ETUDIANTS.length > 0 && (
          <>
            <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
              Forum 2026 · Innovation
            </p>
            <h2
              data-revele
              className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
            >
              PROJETS <span className="font-light italic text-primary">ÉTUDIANTS</span>
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PROJETS_ETUDIANTS.map((p) => (
                <article
                  key={p.nom}
                  data-revele
                  className={`group relative flex flex-col rounded-2xl border-t-4 bg-white p-7 shadow-linkedin transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_60px_rgba(255,152,0,0.15)] ${
                    p.distinction ? "border-primary" : "border-black"
                  }`}
                >
                  {p.distinction && (
                    <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-black">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      {p.distinction}
                    </span>
                  )}
                  <h3 className="text-xl font-extrabold tracking-tight text-black">{p.nom}</h3>
                  {p.auteur && (
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-primary">{p.auteur}</p>
                  )}
                  <p className="mt-4 text-sm leading-relaxed text-black/60">{p.texte}</p>
                </article>
              ))}
            </div>
          </>
        )}

        {TEMOIGNAGE_ALUMNI.citation && (
          <figure
            data-revele
            className="relative mt-16 overflow-hidden rounded-3xl bg-black px-8 py-12 text-white md:px-16 md:py-16"
          >
            <Quote aria-hidden="true" className="absolute -right-4 -top-4 h-40 w-40 text-white/[0.04]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">Forum 2026 · Les alumni</p>
            <blockquote className="mt-5 max-w-3xl text-[1.8rem] font-light italic leading-tight tracking-tight md:text-[2.8rem]">
              «&nbsp;{TEMOIGNAGE_ALUMNI.citation}&nbsp;»
            </blockquote>
            <figcaption className="mt-8 flex flex-col gap-1 border-t border-white/10 pt-6 md:flex-row md:items-end md:justify-between md:gap-10">
              <span>
                <span className="block text-lg font-bold text-primary">{TEMOIGNAGE_ALUMNI.nom}</span>
                <span className="block text-sm text-white/60">{TEMOIGNAGE_ALUMNI.role}</span>
              </span>
              {TEMOIGNAGE_ALUMNI.contexte && (
                <span className="mt-4 max-w-md text-sm leading-relaxed text-white/50 md:mt-0">{TEMOIGNAGE_ALUMNI.contexte}</span>
              )}
            </figcaption>
          </figure>
        )}
      </Revelation>
    </section>
  );
}
