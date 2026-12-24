import { CalendarDays, MapPin, Users } from "lucide-react";

import { formationsAVenir } from "@/lib/accueil";
import { formaterPeriode } from "@/lib/dates";
import { editionEnCours } from "@/lib/editions";

import { CompteARebours } from "./CompteARebours";
import { LiensContact } from "./LiensContact";
import { Revelation } from "./Revelation";

/** Début et fin de l'événement (fin = lendemain du dernier jour, 0 h UTC). */
export function bornesEvenement(forum: { debut: string; fin: string }) {
  const debut = new Date(`${forum.debut}T00:00:00Z`);
  const dernierJour = new Date(`${forum.fin}T00:00:00Z`);
  const fin = new Date(dernierJour.getTime() + 86_400_000);
  return { debut, dernierJour, fin };
}

/**
 * Édition en cours (onglet Éditions) : dates, lieu, grand compte à rebours, puis les formations
 * programmées (base de données) ou l'annonce de leur publication prochaine.
 */
export async function SectionEvenement() {
  const [forum, formations] = await Promise.all([editionEnCours(), formationsAVenir()]);
  const ouvertes = formations.some((f) => f.inscriptionsOuvertes);
  const { debut, dernierJour, fin } = bornesEvenement(forum);
  const periode = formaterPeriode(debut, dernierJour);

  return (
    <section id="evenement" className="relative scroll-mt-20 overflow-hidden bg-black px-4 py-16 text-white md:py-24">
      <div aria-hidden="true" className="hero-grille pointer-events-none absolute inset-0 opacity-30" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.18),transparent)]"
      />
      <Revelation className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
        <p data-revele className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          Prochaine édition
        </p>
        <h2 data-revele className="mt-4 text-[3.4rem] font-extrabold leading-none tracking-tighter md:text-[6.5rem]">
          {forum.code}
        </h2>
        <p data-revele className="mt-3 text-lg font-light text-white/70 md:text-2xl">
          {forum.edition} du <span className="italic text-primary">{forum.nom}</span>
        </p>
        <ul data-revele className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
          <li className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="first-letter:uppercase">{periode}</span>
          </li>
          <li className="flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            {forum.lieu}
          </li>
        </ul>

        <div data-revele className="mt-12">
          <CompteARebours
            cible={debut.toISOString()}
            fin={fin.toISOString()}
            libelle={`Ouverture du ${forum.code} dans`}
            pendant={`Le ${forum.code} a lieu en ce moment : ${forum.lieu}`}
          />
        </div>

        {forum.theme && (
          <div className="mt-20 w-full max-w-5xl">
            <p data-revele className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
              Thème de l&apos;édition
            </p>
            <h3 data-revele className="mt-4 text-[2rem] font-extrabold leading-tight tracking-tighter md:text-[3.4rem]">
              {forum.theme}
            </h3>
            {forum.sousTheme && (
              <p data-revele className="mx-auto mt-4 max-w-3xl text-lg font-light italic text-white/60 md:text-xl">
                {forum.sousTheme}
              </p>
            )}
            {forum.panels.length > 0 && (
              <ol className="mt-10 grid gap-4 text-left md:grid-cols-3">
                {forum.panels.map((panel, i) => (
                  <li
                    key={panel}
                    data-revele
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-primary/60"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-6 text-[6rem] font-extrabold leading-none text-white/[0.04] transition-colors group-hover:text-primary/10"
                    >
                      {i + 1}
                    </span>
                    <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Panel {i + 1}</p>
                    <p className="relative mt-3 text-[15px] leading-relaxed text-white/85">{panel}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        <div id="formations" className="mt-20 w-full scroll-mt-28">
          <h3 data-revele className="text-[1.6rem] font-extrabold tracking-tighter md:text-[2.2rem]">
            FORMATIONS <span className="font-light italic text-primary">AU PROGRAMME</span>
          </h3>

          {formations.length === 0 ? (
            <div data-revele className="mx-auto mt-6 flex max-w-2xl flex-col items-center gap-6">
              <p className="text-base font-light text-white/60 md:text-lg">
                Le programme des formations et l&apos;ouverture des inscriptions seront annoncés ici. Suivez le CJP pour
                ne rien manquer.
              </p>
              <LiensContact sombre />
            </div>
          ) : (
            <>
              {ouvertes && (
                <div
                  data-revele
                  className="mx-auto mt-8 max-w-2xl rounded-2xl border border-primary/30 bg-primary/[0.06] p-5 text-sm text-white/80"
                >
                  <p className="font-semibold text-primary">Les inscriptions sont ouvertes.</p>
                  <p className="mt-1">
                    Le formulaire d&apos;inscription en ligne arrive très bientôt sur cette plateforme. En attendant,
                    inscrivez-vous auprès du CJP :
                  </p>
                  <div className="mt-3 flex justify-center">
                    <LiensContact sombre />
                  </div>
                </div>
              )}
              <ul className="mt-10 grid w-full gap-4 text-left md:grid-cols-2 lg:grid-cols-3">
                {formations.map((f) => (
                  <li
                    key={f.id}
                    data-revele
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-primary/60"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100"
                    />
                    <div className="flex items-center justify-between gap-3">
                      {f.evenement && (
                        <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">{f.evenement}</span>
                      )}
                      <span
                        className={`ml-auto rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          f.inscriptionsOuvertes ? "bg-primary text-black" : "bg-white/10 text-white/60"
                        }`}
                      >
                        {f.inscriptionsOuvertes ? "Inscriptions ouvertes" : "Bientôt"}
                      </span>
                    </div>
                    <h4 className="mt-4 text-lg font-bold leading-snug text-white">{f.titre}</h4>
                    {f.description && <p className="mt-2 line-clamp-3 text-sm text-white/60">{f.description}</p>}
                    <div className="mt-auto flex flex-col gap-1.5 pt-5 text-xs text-white/50">
                      <span className="flex items-center gap-2">
                        <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {formaterPeriode(new Date(f.dateDebut), new Date(f.dateFin))}
                      </span>
                      {f.lieu && (
                        <span className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          {f.lieu}
                        </span>
                      )}
                      {f.capacite && (
                        <span className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          {f.capacite} places
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Revelation>
    </section>
  );
}
