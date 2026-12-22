import { CalendarDays, ShieldCheck, Trophy } from "lucide-react";
import Image from "next/image";

import { CONCOURS_CHAMPIONS, EQUIPES_CHAMPIONS, RESULTAT_CHAMPIONS } from "@/lib/site";

import { AnimationChampions } from "./AnimationChampions";

/**
 * « Nos champions » : les grands frères du CJP à l'ARPT Cyber Challenge 2026.
 * Données dans src/lib/site.ts (EQUIPES_CHAMPIONS), photos dans public/finaliste/.
 * Les affiches officielles sont recadrées en haut pour ne pas répéter le nom imprimé dessous.
 */
export function SectionChampions() {
  if (EQUIPES_CHAMPIONS.length === 0) return null;
  const c = CONCOURS_CHAMPIONS;

  return (
    <section id="champions" className="relative scroll-mt-20 overflow-hidden bg-white px-4 py-16 md:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <AnimationChampions className="relative mx-auto max-w-6xl">
        <p className="flex items-center justify-center gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          <Trophy className="ch-trophee h-4 w-4" aria-hidden="true" />
          <span className="ch-surtitre-texte">Fierté du club</span>
        </p>
        <h2
          className="ch-titre mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
        >
          NOS <span className="font-light italic text-primary">CHAMPIONS</span>
        </h2>
        <p className="ch-intro mx-auto mt-4 max-w-2xl text-center text-black/60">
          Nos grands frères ont porté les couleurs du CJP jusqu&apos;en {c.etape.toLowerCase()} de
          l&apos;<strong className="text-black">{c.nom}</strong>. Bravo à eux !
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold uppercase tracking-wider">
          <span className="ch-pastille inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-primary">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {RESULTAT_CHAMPIONS} · {c.etape}
          </span>
          <span className="ch-pastille inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-black/70">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            {c.dates}
          </span>
          <span className="ch-pastille rounded-full border border-black/10 px-4 py-2 text-black/70">
            {c.organisateur} × {c.partenaire}
          </span>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          {EQUIPES_CHAMPIONS.map((e) => (
            <div
              key={e.equipe}
              className="ch-equipe relative overflow-hidden rounded-3xl bg-black p-5 text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] md:p-7"
            >
              <span
                aria-hidden="true"
                className="ch-reflet pointer-events-none absolute inset-y-0 left-0 z-10 w-1/4 -translate-x-[150%] -skew-x-12 bg-gradient-to-r from-transparent via-primary/25 to-transparent"
              />
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="ch-libelle text-[11px] font-semibold uppercase tracking-[0.35em] text-white/50">Équipe</p>
                <p className="ch-nom-equipe font-mono text-2xl font-extrabold tracking-tight text-primary md:text-3xl">{e.equipe}</p>
              </div>
              <ul className="grid grid-cols-2 gap-4 md:gap-5">
                {e.membres.map((m) => (
                  <li key={m.nom} className="group">
                    <div className="ch-cadre relative aspect-[4/3.7] overflow-hidden rounded-2xl bg-white ring-1 ring-white/10 transition duration-500 group-hover:ring-primary">
                      <Image
                        src={m.photo}
                        alt={`${m.nom}, équipe ${e.equipe}, ${c.nom}`}
                        fill
                        sizes="(min-width: 1024px) 260px, 45vw"
                        className="ch-photo object-cover object-top transition-transform duration-700 group-hover:scale-105"
                      />
                      <span className="ch-badge absolute bottom-3 left-[calc(50%-3rem)] w-24 rounded-full bg-primary text-center px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-black shadow-lg">
                        {RESULTAT_CHAMPIONS.replace(/s$/, "")}
                      </span>
                    </div>
                    <p className="ch-identite mt-3 text-sm font-bold leading-tight md:text-base">{m.nom}</p>
                    <p className="ch-identite font-mono text-xs text-primary">@{m.pseudo}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </AnimationChampions>
    </section>
  );
}
