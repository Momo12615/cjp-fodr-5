import { partenairesPublics } from "@/lib/partenaires";
import { formateursPublics } from "@/lib/formateurs";
import { initiales } from "@/lib/regles-formateurs";
import { PARTENAIRES_TEXTE } from "@/lib/site";

import { AnimationFormateurs } from "./AnimationFormateurs";
import { BandeauPartenaires, type Partenaire } from "./BandeauPartenaires";
import { Revelation } from "./Revelation";

/**
 * Partenaires (gérés dans Administration → Partenaires, en bandeau qui défile ou en grille)
 * et formateurs (Administration → Formateurs). Chaque partie n'apparaît que si elle a du contenu.
 */
export async function SectionPartenaires() {
  const [partenaires, formateurs]: [Partenaire[], Awaited<ReturnType<typeof formateursPublics>>] = await Promise.all([
    partenairesPublics(),
    formateursPublics(),
  ]);

  if (partenaires.length === 0 && formateurs.length === 0) return null;

  return (
    <section id="partenaires" className="scroll-mt-20 overflow-hidden bg-[#fcfcfc] px-4 pt-10 pb-10 md:pt-12 md:pb-12">
      {partenaires.length > 0 && (
        <Revelation className="mx-auto max-w-6xl">
          <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            Ils nous soutiennent
          </p>
          <h2
            data-revele
            className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
          >
            NOS <span className="font-light italic text-primary">PARTENAIRES</span>
          </h2>
          {PARTENAIRES_TEXTE && (
            <p data-revele className="mx-auto mt-4 max-w-2xl text-center text-black/60">
              {PARTENAIRES_TEXTE}
            </p>
          )}
          <div data-revele>
            <BandeauPartenaires partenaires={partenaires} />
          </div>
        </Revelation>
      )}

      {formateurs.length > 0 && (
        <AnimationFormateurs className={`mx-auto max-w-6xl ${partenaires.length > 0 ? "mt-28" : ""}`}>
          <p className="fo-surtitre text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            Ils transmettent
          </p>
          <h2 className="fo-titre mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]">
            NOS <span className="font-light italic text-primary">FORMATEURS</span>
          </h2>
          <ul className="mt-14 flex flex-wrap justify-center gap-x-6 gap-y-10">
            {formateurs.map((f) => (
              <li key={f.id} className="fo-carte group w-[calc(50%-0.75rem)] text-center md:w-[calc(25%-1.125rem)]">
                <div className="fo-cadre relative mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center overflow-hidden rounded-2xl bg-black">
                  {f.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/formateurs/[id]/photo, déjà réduite
                    <img
                      src={f.photo}
                      alt={f.nom}
                      loading="lazy"
                      className="fo-photo h-full w-full object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="fo-initiales flex h-24 w-24 items-center justify-center rounded-full border-2 border-primary text-3xl font-extrabold text-primary"
                    >
                      {initiales(f.nom)}
                    </span>
                  )}
                </div>
                <span aria-hidden="true" className="fo-trait mx-auto mt-4 block h-[3px] w-10 origin-center rounded-full bg-primary" />
                <p className="mt-3 overflow-hidden">
                  <span className="fo-nom block font-bold text-black">{f.nom}</span>
                </p>
                <p className="fo-specialite text-xs uppercase tracking-wider text-primary">{f.specialite}</p>
                {f.bio && <p className="fo-bio mx-auto mt-2 max-w-[240px] text-[13px] leading-snug text-black/55">{f.bio}</p>}
              </li>
            ))}
          </ul>
        </AnimationFormateurs>
      )}
    </section>
  );
}
