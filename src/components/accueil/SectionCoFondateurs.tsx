import { cofondateursPublics } from "@/lib/cofondateurs";
import { initiales } from "@/lib/regles-formateurs";

import { AnimationCoFondateurs } from "./AnimationCoFondateurs";

/**
 * « Nos co-fondateurs », juste avant le comité : grands portraits numérotés, rôle, ce qu'ils
 * font aujourd'hui et une courte présentation. Données : Administration → Co-fondateurs.
 * N'apparaît que s'il y a un co-fondateur visible. Animation : AnimationCoFondateurs (classes cf-…).
 */
export async function SectionCoFondateurs() {
  const fondateurs = await cofondateursPublics();
  if (fondateurs.length === 0) return null;

  return (
    <section id="cofondateurs" className="scroll-mt-20 overflow-hidden bg-[#f7f5f2] px-4 py-16 md:py-24">
      <AnimationCoFondateurs className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center">
          <p className="cf-surtitre flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            <span aria-hidden="true" className="cf-surtitre-trait h-px w-8 origin-right bg-primary" />
            Là où tout a commencé
            <span aria-hidden="true" className="cf-surtitre-trait h-px w-8 origin-left bg-primary" />
          </p>
          <h2 className="cf-titre mt-3 text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]">
            Nos <span className="font-light italic text-primary">co-fondateurs</span>
          </h2>
          <p className="cf-intro mt-4 max-w-xl text-[15px] text-black/55">
            Ceux qui ont posé les premières pierres du club.
          </p>
        </div>

        <ul className="mt-14 flex flex-wrap justify-center gap-8">
          {fondateurs.map((f, i) => (
            <li key={f.id} className="cf-carte group relative w-full max-w-sm sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.34rem)]">
              <div className="cf-cadre relative aspect-[4/5] overflow-hidden rounded-3xl bg-black shadow-xl shadow-black/10">
                {f.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/cofondateurs/[id]/photo, déjà réduite
                  <img
                    src={f.photo}
                    alt={f.nom}
                    loading="lazy"
                    decoding="async"
                    className="cf-photo h-full w-full object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center">
                    <span className="cf-initiales flex h-32 w-32 items-center justify-center rounded-full border-2 border-primary text-5xl font-extrabold text-primary">
                      {initiales(f.nom)}
                    </span>
                  </span>
                )}
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                <span aria-hidden="true" className="cf-numero absolute bottom-3 left-5 text-6xl font-extrabold leading-none text-white/90">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span aria-hidden="true" className="cf-barre absolute bottom-0 right-0 top-0 w-1.5 origin-bottom bg-primary" />
              </div>
              <div className="mt-5 px-1 text-left">
                <h3 className="overflow-hidden text-xl font-extrabold tracking-tight text-black">
                  <span className="cf-nom block">{f.nom}</span>
                </h3>
                <p className="cf-role mt-1 text-xs font-bold uppercase tracking-[0.2em] text-primary">{f.role}</p>
                {f.parcours && (
                  <p className="cf-parcours mt-2 text-[13px] text-black/70">
                    <span className="font-semibold text-black">Aujourd&apos;hui :</span> {f.parcours}
                  </p>
                )}
                {f.bio && (
                  <p className="cf-bio mt-3 border-l-2 border-primary/60 pl-3 text-[13px] italic leading-relaxed text-black/55">{f.bio}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </AnimationCoFondateurs>
    </section>
  );
}
