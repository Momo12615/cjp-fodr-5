import { panelistesPublics } from "@/lib/panelistes";
import { initiales } from "@/lib/regles-formateurs";
import { grouperParPanel } from "@/lib/regles-panelistes";
import { editionEnCours } from "@/lib/editions";

import { AnimationFormateurs } from "./AnimationFormateurs";

/**
 * « Nos panélistes » de l'édition en cours, groupés par panel, juste après l'événement. Données :
 * Administration → Panélistes. N'apparaît que s'il y en a un de visible. Même animation que les
 * formateurs (classes fo-…).
 */
export async function SectionPanelistes() {
  const forum = await editionEnCours();
  const panelistes = await panelistesPublics(forum.code);
  if (panelistes.length === 0) return null;
  const groupes = grouperParPanel(panelistes, forum);

  return (
    <section id="panelistes" className="scroll-mt-20 overflow-hidden bg-[#fcfcfc] px-4 py-16 md:py-24">
      <AnimationFormateurs className="mx-auto max-w-6xl">
        <p className="fo-surtitre text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          Ils ouvrent le débat · {forum.code}
        </p>
        <h2 className="fo-titre mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]">
          NOS <span className="font-light italic text-primary">PANÉLISTES</span>
        </h2>
        {groupes.map((g) => (
          <div key={g.panel} className="mt-14">
            <h3 className="mx-auto max-w-2xl text-center text-lg font-extrabold leading-snug text-black md:text-xl">{g.panel}</h3>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-10">
              {g.membres.map((p) => (
                <li key={p.id} className="fo-carte group w-[calc(50%-0.75rem)] text-center md:w-[calc(25%-1.125rem)]">
                  <div className="fo-cadre relative mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center overflow-hidden rounded-2xl bg-black">
                    {p.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/panelistes/[id]/photo, déjà réduite
                      <img
                        src={p.photo}
                        alt={p.nom}
                        loading="lazy"
                        className="fo-photo h-full w-full object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="fo-initiales flex h-24 w-24 items-center justify-center rounded-full border-2 border-primary text-3xl font-extrabold text-primary"
                      >
                        {initiales(p.nom)}
                      </span>
                    )}
                  </div>
                  <span aria-hidden="true" className="fo-trait mx-auto mt-4 block h-[3px] w-10 origin-center rounded-full bg-primary" />
                  <p className="mt-3 overflow-hidden">
                    <span className="fo-nom block font-bold text-black">{p.nom}</span>
                  </p>
                  <p className="fo-specialite text-xs uppercase tracking-wider text-primary">{p.moderateur ? "Modération" : "Panéliste"}</p>
                  {(p.fonction || p.bio) && (
                    <div className="fo-bio mx-auto mt-2 max-w-[240px] text-[13px] leading-snug text-black/55">
                      {p.fonction && <p className="font-semibold text-black/75">{p.fonction}</p>}
                      {p.bio && <p className="mt-1">{p.bio}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </AnimationFormateurs>
    </section>
  );
}
