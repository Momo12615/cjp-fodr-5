import { ArrowRight, TrendingUp } from "lucide-react";

import { IMPACT } from "@/lib/site";

import { AnneauDevenir } from "./AnneauDevenir";
import { Compteur } from "./Compteur";
import { Revelation } from "./Revelation";

/** Impact sur l'emploi 2023 → 2026 et devenir des anciens (CJP Magazine). */
export function SectionImpact() {
  const { stagesDebut, stagesFin } = IMPACT;
  return (
    <section id="impact" className="scroll-mt-20 bg-white px-4 py-16 md:py-20">
      <Revelation className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
        <div>
          <p data-revele className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            {stagesDebut.annee} — {stagesFin.annee} · Impact sur l&apos;emploi
          </p>
          <h2
            data-revele
            className="mt-3 text-[2.2rem] font-extrabold leading-[1.05] tracking-tighter text-black md:text-[3.4rem]"
          >
            DE {stagesDebut.valeur} À <span className="font-light italic text-primary">{stagesFin.valeur} STAGES</span>
          </h2>
          <div data-revele className="mt-10 flex items-center gap-6 md:gap-10">
            <div className="[&>div]:items-start">
              <Compteur valeur={stagesDebut.valeur} libelle={`Stages · ${stagesDebut.annee}`} clair grand />
            </div>
            <ArrowRight className="h-8 w-8 shrink-0 text-primary md:h-10 md:w-10" aria-hidden="true" />
            <div className="[&>div]:items-start [&_span:first-child]:text-primary">
              <Compteur valeur={stagesFin.valeur} libelle={`Stages · ${stagesFin.annee}`} clair grand />
            </div>
          </div>
          <p
            data-revele
            className="mt-10 inline-flex items-center gap-3 rounded-full bg-primary/10 px-5 py-2.5 text-sm font-semibold text-black"
          >
            <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />+{IMPACT.croissance} % de croissance en trois ans
          </p>
        </div>

        <div data-revele className="rounded-3xl border border-black/5 bg-[#fcfcfc] p-8 shadow-linkedin md:p-10">
          <h3 className="text-center text-xl font-bold tracking-tight text-black sm:text-left">Que deviennent nos anciens ?</h3>
          <div className="mt-8">
            <AnneauDevenir parts={IMPACT.devenir} />
          </div>
          <p className="mt-8 text-xs leading-relaxed text-black/50">{IMPACT.note}</p>
        </div>
      </Revelation>
    </section>
  );
}
