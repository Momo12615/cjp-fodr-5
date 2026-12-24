import type { CSSProperties } from "react";
import { Handshake, Lightbulb, Star, UsersRound, type LucideIcon } from "lucide-react";

import { PictoComite } from "@/components/comite/PictoComite";
import { comitePublic, type MembrePublic } from "@/lib/comite";
import { editionEnCours } from "@/lib/editions";
import { etagesOrganigramme } from "@/lib/organigramme";
import { COMITE_DEVISE, COMITE_VALEURS } from "@/lib/site";

import { AnimationComite } from "./AnimationComite";

/**
 * Comité d'organisation en organigramme, d'après l'affiche du comité : fond noir, cartes
 * à étiquette orange, pictogramme (ou photo) dans un cercle, traits qui relient les étages.
 * Les étages sont les pôles (Administration → Comité), pour l'édition en cours. N'apparaît que s'il y a un membre visible.
 * Apparition animée étage par étage : voir AnimationComite (classes co-…).
 */

const ICONES_VALEURS: Record<(typeof COMITE_VALEURS)[number]["icone"], LucideIcon> = {
  engagement: Handshake,
  collaboration: UsersRound,
  innovation: Lightbulb,
  excellence: Star,
};

function Devise({ className = "" }: { className?: string }) {
  if (!COMITE_DEVISE) return null;
  const [premier, ...reste] = COMITE_DEVISE.split(" ");
  return (
    <p className={`flex items-center justify-center gap-4 text-center ${className}`}>
      <span aria-hidden="true" className="co-devise-trait h-px w-10 origin-right bg-gradient-to-r from-transparent to-primary sm:w-24" />
      <span className="co-devise-texte text-sm font-extrabold uppercase italic tracking-wide md:text-lg">
        {premier} <span className="text-primary">{reste.join(" ")}</span>
      </span>
      <span aria-hidden="true" className="co-devise-trait h-px w-10 origin-left bg-gradient-to-l from-transparent to-primary sm:w-24" />
    </p>
  );
}

function Carte({ m, grand }: { m: MembrePublic; grand: boolean }) {
  return (
    <div className="group flex h-full flex-col">
      {/* L'étiquette pousse vers le haut : les cartes d'une même ligne restent alignées en bas. */}
      <p className="co-etiquette relative z-[1] mx-auto -mb-3 mt-auto w-[90%] rounded-md bg-primary px-2 py-1.5 text-center text-[10px] font-extrabold uppercase leading-tight tracking-wide text-black shadow-[0_6px_20px_rgba(255,152,0,0.25)] md:text-[11px]">
        {m.poste}
      </p>
      <div className="flex flex-col items-center rounded-xl border border-primary/50 bg-gradient-to-b from-[#161616] to-black px-3 pb-4 pt-7 transition duration-500 group-hover:-translate-y-1 group-hover:border-primary group-hover:shadow-[0_18px_50px_rgba(255,152,0,0.18)]">
        <span
          className={`co-cercle relative flex items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-black shadow-[inset_0_0_18px_rgba(255,152,0,0.18)] ${
            grand ? "h-24 w-24 md:h-28 md:w-28" : "h-20 w-20"
          }`}
        >
          {m.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/comite/[id]/photo, déjà réduite
            <img src={m.photo} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <PictoComite icone={m.icone} className={`text-primary ${grand ? "h-11 w-11 md:h-12 md:w-12" : "h-9 w-9"}`} />
          )}
        </span>
        <p className={`co-nom mt-3 flex min-h-[2.6em] items-center text-center font-extrabold uppercase leading-tight text-white ${grand ? "text-sm md:text-base" : "text-[12px] md:text-[13px]"}`}>
          {m.nom}
        </p>
      </div>
    </div>
  );
}

export async function SectionComite() {
  const forum = await editionEnCours();
  const membres = await comitePublic(forum.code);
  if (membres.length === 0) return null;
  const etages = etagesOrganigramme(membres, 5);

  return (
    <section id="comite" className="relative scroll-mt-20 overflow-hidden bg-[#070707] px-4 py-16 text-white md:py-24">
      {/* Décor : halos dorés et traits obliques, comme sur l'affiche */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -left-20 top-24 h-px w-[45%] -rotate-[28deg] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <div className="absolute -right-20 bottom-24 h-px w-[45%] -rotate-[28deg] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      </div>

      <AnimationComite className="relative mx-auto max-w-6xl">
        <p className="co-surtitre text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          Ils font le forum · {forum.code}
        </p>
        <h2 className="co-titre mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter md:text-[3.2rem]">
          COMITÉ <span className="font-light italic text-primary">D&apos;ORGANISATION</span>
        </h2>
        <div className="co-devise-haut">
          <Devise className="mt-5" />
        </div>

        <div className="mt-12 flex flex-col items-center">
          {etages.map((etage, e) => {
            const n = etage.membres.length;
            const grand = etage.pole === "DIRECTION";
            const relie = e > 0;
            return (
              <div key={`${etage.pole}-${e}`} className="co-etage flex w-full flex-col items-center">
                {/* Trait vertical qui descend de l'étage précédent */}
                {relie && <span aria-hidden="true" className="co-tronc h-8 w-px bg-gradient-to-b from-primary/30 to-primary md:h-10" />}
                <ul
                  style={{ "--n": n } as CSSProperties}
                  className={`relative flex w-full flex-wrap justify-center gap-x-4 gap-y-6 md:grid md:w-auto ${
                    grand ? "md:[grid-template-columns:repeat(var(--n),14rem)] md:gap-x-10" : "md:[grid-template-columns:repeat(var(--n),11rem)]"
                  }`}
                >
                  {/* Barre horizontale reliant les cartes (écrans larges : une seule ligne par étage) */}
                  {relie && n > 1 && (
                    <span
                      aria-hidden="true"
                      className={`co-barre absolute top-0 hidden h-px bg-primary md:block ${grand ? "inset-x-[7rem]" : "inset-x-[5.5rem]"}`}
                    />
                  )}
                  {etage.membres.map((m) => (
                    <li
                      key={m.id}
                      className={`co-carte flex flex-col md:w-auto ${n === 1 ? "w-full max-w-[15rem]" : "w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.7rem)]"}`}
                    >
                      {relie && n > 1 && <span aria-hidden="true" className="co-tige mx-auto hidden h-5 w-px bg-primary md:block" />}
                      <Carte m={m} grand={grand} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {COMITE_VALEURS.length > 0 && (
          <ul className="co-valeurs mx-auto mt-16 grid max-w-5xl grid-cols-2 gap-y-6 border-y border-primary/20 py-6 md:grid-cols-4">
            {COMITE_VALEURS.map((v, i) => {
              const Icone = ICONES_VALEURS[v.icone];
              return (
                <li key={v.titre} className={`co-valeur flex items-center gap-3 px-4 ${i > 0 ? "md:border-l md:border-primary/20" : ""}`}>
                  <Icone aria-hidden="true" className="co-valeur-icone h-8 w-8 shrink-0 text-primary" strokeWidth={1.6} />
                  <div>
                    <p className="text-[12px] font-extrabold uppercase tracking-wider text-primary">{v.titre}</p>
                    <p className="text-[12px] leading-snug text-white/60">{v.texte}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="co-devise-bas">
          <Devise className="mt-10" />
        </div>
      </AnimationComite>
    </section>
  );
}
