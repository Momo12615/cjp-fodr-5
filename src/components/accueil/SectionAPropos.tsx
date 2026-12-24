import Image from "next/image";
import { BookOpen, GraduationCap, Handshake, Lightbulb, Quote, Target, Users } from "lucide-react";

import { bilanEditions } from "@/lib/accueil";
import { parcours } from "@/lib/parcours";
import { ACTIVITES, AMBITION, CHIFFRES_CLES, MISSION, OBJECTIFS, PHOTOS_CJP, SLOGAN } from "@/lib/site";

import { Compteur } from "./Compteur";
import { Revelation } from "./Revelation";

const ICONES = [Lightbulb, BookOpen, GraduationCap, Handshake, Users, Target];

/**
 * « À propos du CJP » : mission et objectifs (site officiel), ambition, activités et chiffres clés
 * (CJP Magazine), bilan des éditions sur la plateforme (base).
 */
export async function SectionAPropos() {
  const [editions, etapes] = await Promise.all([bilanEditions(), parcours()]);

  return (
    <section id="a-propos" className="circuit-bg scroll-mt-20 px-4 py-16 md:py-20">
      <Revelation className="relative z-[2] mx-auto max-w-6xl">
        <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          À propos
        </p>
        <h2
          data-revele
          className="mx-auto mt-3 max-w-4xl text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
        >
          LE CLUB DES <span className="font-light italic text-primary">JEUNES PROGRAMMEURS</span>
        </h2>
        <p data-revele className="mx-auto mt-8 max-w-3xl text-center text-lg leading-relaxed text-black/60 md:text-2xl">
          {MISSION}
        </p>

        <figure
          data-revele
          className="relative mx-auto mt-12 max-w-2xl overflow-hidden border-l-2 border-primary bg-[#f9f9f9] p-8 md:p-10"
        >
          <Quote aria-hidden="true" className="absolute right-4 top-4 h-12 w-12 text-black/5" />
          <blockquote className="relative text-lg italic text-[#6b6b6b] md:text-xl">«&nbsp;{SLOGAN}&nbsp;»</blockquote>
          <figcaption className="mt-3 text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Slogan du CJP</figcaption>
        </figure>

        <div className="mx-auto mt-16 grid max-w-5xl items-start gap-10 md:grid-cols-2">
          <div data-revele>
            <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">Notre ambition</p>
            <p className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-black md:text-3xl">{AMBITION}</p>
          </div>
          <ol data-revele className="flex flex-col">
            {ACTIVITES.map((a, i) => (
              <li
                key={a}
                className="group flex items-baseline gap-5 border-b border-black/10 py-3.5 transition-colors hover:border-primary"
              >
                <span className="font-mono text-sm text-primary">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-lg font-semibold text-black transition-transform duration-300 group-hover:translate-x-1">
                  {a}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {PHOTOS_CJP.length > 0 && (
          <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-2">
            {PHOTOS_CJP.map((p, i) => (
              <figure
                key={p.image}
                data-revele
                className={`overflow-hidden rounded-2xl shadow-xl ${i % 2 ? "md:mt-12" : ""}`}
              >
                <Image
                  src={p.image}
                  alt={p.alt}
                  width={p.largeur}
                  height={p.hauteur}
                  sizes="(min-width: 768px) 450px, 100vw"
                  className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-[1.03]"
                />
              </figure>
            ))}
          </div>
        )}

        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OBJECTIFS.map((o, i) => {
            const Icone = ICONES[i % ICONES.length];
            return (
              <article
                key={o.titre}
                data-revele
                className="group rounded-2xl border border-black/5 bg-white p-7 shadow-linkedin transition-shadow hover:shadow-[0_20px_60px_rgba(255,152,0,0.15)]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-black text-primary transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                  <Icone className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-[15px] font-bold uppercase tracking-wide text-black">{o.titre}</h3>
                <p className="mt-2 text-sm leading-relaxed text-black/60">{o.texte}</p>
              </article>
            );
          })}
        </div>

        <div data-revele className="mt-20 rounded-3xl bg-black px-6 py-12 text-center text-white md:px-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">En chiffres</p>
          <p className="mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">
            Une promesse tenue, <span className="font-light italic text-primary">mai après mai.</span>
          </p>
          <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            <Compteur valeur={etapes.length} libelle={`Éditions depuis ${etapes[0]?.annee ?? 2023}`} />
            {CHIFFRES_CLES.map((c) => (
              <Compteur key={c.libelle} valeur={c.valeur} prefixe={c.prefixe} libelle={c.libelle} />
            ))}
          </div>
          {editions.length > 0 && (
            <div className="mt-12 border-t border-white/10 pt-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-white/40">Sur cette plateforme</p>
              <div className="mt-6 flex flex-col gap-8">
                {editions.map((e) => (
                  <div key={e.evenement} className="flex flex-col items-center gap-5">
                    <p className="text-xl font-extrabold tracking-tight md:text-2xl">
                      {e.evenement}
                      {e.annee > 0 && <span className="ml-2 font-light italic text-primary">{e.annee}</span>}
                    </p>
                    <div className="flex flex-wrap justify-center gap-x-14 gap-y-6">
                      <Compteur valeur={e.formations} libelle="Formations" />
                      <Compteur valeur={e.certificats} libelle="Certificats délivrés" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Revelation>
    </section>
  );
}
