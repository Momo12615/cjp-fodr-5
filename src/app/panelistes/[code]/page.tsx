import type { Metadata } from "next";
import { after } from "next/server";
import { CalendarDays, MapPin } from "lucide-react";

import { Cadre, heureRequete, Indisponible } from "@/app/inscription/PageInscription";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { trouverLienPaneliste } from "@/lib/liensPanelistes";
import { EVENEMENT } from "@/lib/site";

import { FormulairePaneliste } from "./FormulairePaneliste";

export const metadata: Metadata = {
  title: "Fiche panéliste",
  description: "Formulaire des panélistes du forum du Club des Jeunes Programmeurs.",
  robots: { index: false, follow: false },
};
export const instant = false;

/** Un panéliste invité remplit sa fiche ; un administrateur la valide avant qu'elle soit publiée. */
export default async function FichePaneliste({ params }: PageProps<"/panelistes/[code]">) {
  const { code } = await params;
  const lien = await trouverLienPaneliste(code, await heureRequete());
  if (!lien) {
    return <Indisponible titre="Lien indisponible" texte="Ce lien n'est plus valide. Demandez un nouveau lien aux organisateurs." />;
  }
  // Compteur de visites, après l'envoi de la réponse.
  after(() => prisma.lienPaneliste.update({ where: { id: lien.id }, data: { visites: { increment: 1 } } }).catch(() => undefined));
  const periode = formaterPeriode(new Date(`${EVENEMENT.debut}T00:00:00Z`), new Date(`${EVENEMENT.fin}T00:00:00Z`));

  return (
    <Cadre>
      <section className="relative overflow-hidden rounded-t-2xl bg-black px-6 py-8 text-white md:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.3),transparent)]"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            {EVENEMENT.code} · {EVENEMENT.edition}
          </p>
          <h1 className="mt-3 text-[1.9rem] font-extrabold leading-[1.1] tracking-tighter md:text-[2.4rem]">
            FICHE <span className="font-light italic text-primary">PANÉLISTE</span>
          </h1>
          <p className="mt-3 text-sm text-white/60">
            {lien.panel ? `Panel « ${lien.panel} »` : "Présentez-vous et choisissez le panel auquel vous participez."}
          </p>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-white/55">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} className="text-primary" /> {periode}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-primary" /> {EVENEMENT.lieu}
            </span>
          </p>
        </div>
      </section>
      <div className="relative rounded-b-2xl border border-t-0 border-gray-200 bg-white p-6 shadow-sm md:p-10">
        <FormulairePaneliste code={code} panels={EVENEMENT.panels} panelImpose={lien.panel} />
      </div>
    </Cadre>
  );
}
