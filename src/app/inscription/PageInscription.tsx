import { after } from "next/server";
import { connection } from "next/server";
import { CalendarDays, CircleX, MapPin } from "lucide-react";

import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { formationsAuChoix } from "@/lib/inscriptions";
import { codeLienValide, etatLien } from "@/lib/liens";
import { editionEnCours } from "@/lib/editions";

import { FormulaireInscription } from "./FormulaireInscription";

export async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

export function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <main className="circuit-bg flex min-h-dvh flex-1 flex-col justify-center px-4 py-10 md:py-16">
      <div className="relative z-[2] mx-auto w-full max-w-2xl">{children}</div>
    </main>
  );
}

export function Indisponible({ titre, texte }: { titre: string; texte: string }) {
  return (
    <Cadre>
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm md:p-10">
        <CircleX className="mx-auto text-black/30" size={52} strokeWidth={1.6} />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-black">{titre}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-black/55">{texte}</p>
      </div>
    </Cadre>
  );
}

/**
 * Formulaire public d'inscription. Sans `code` : toutes les formations ouvertes.
 * Avec `code` : lien partagé (comptage des visites, éventuellement réservé à une formation).
 */
export async function PageInscription({ code }: { code?: string }) {
  const maintenant = await heureRequete();

  let lien: { id: string; formationId: string | null } | null = null;
  if (code !== undefined) {
    const trouve = codeLienValide(code)
      ? await prisma.lienInscription.findUnique({
          where: { code },
          select: { id: true, actif: true, expireLe: true, formationId: true },
        })
      : null;
    const etat = trouve ? etatLien(trouve, maintenant) : null;
    if (!trouve || etat !== "actif") {
      return (
        <Indisponible
          titre={etat === "expire" ? "Lien expiré" : "Lien indisponible"}
          texte="Ce lien d'inscription n'est plus valide. Demandez un nouveau lien aux organisateurs."
        />
      );
    }
    lien = trouve;
    const id = trouve.id;
    // Compteur de visites, après l'envoi de la réponse.
    after(() => prisma.lienInscription.update({ where: { id }, data: { visites: { increment: 1 } } }).catch(() => undefined));
  }

  const formations = await formationsAuChoix(true);
  const imposee = lien?.formationId ? formations.find((f) => f.id === lien.formationId) : undefined;

  if (lien?.formationId && !imposee) {
    return (
      <Indisponible
        titre="Inscriptions fermées"
        texte="Les inscriptions à cette formation sont fermées pour le moment."
      />
    );
  }
  if (formations.length === 0) {
    return (
      <Indisponible
        titre="Inscriptions fermées"
        texte="Aucune formation n'est ouverte aux inscriptions pour le moment. Revenez bientôt !"
      />
    );
  }

  const forum = await editionEnCours();
  const periode = formaterPeriode(new Date(`${forum.debut}T00:00:00Z`), new Date(`${forum.fin}T00:00:00Z`));

  return (
    <Cadre>
      <section className="relative overflow-hidden rounded-t-2xl bg-black px-6 py-8 text-white md:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.3),transparent)]"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            {forum.code} · {forum.edition}
          </p>
          <h1 className="mt-3 text-[1.9rem] font-extrabold leading-[1.1] tracking-tighter md:text-[2.4rem]">
            FORMULAIRE <span className="font-light italic text-primary">D&apos;INSCRIPTION</span>
          </h1>
          <p className="mt-3 text-sm text-white/60">
            {imposee ? `Formation « ${imposee.titre} »` : "Choisissez la formation que vous souhaitez suivre."}
          </p>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-white/55">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} className="text-primary" /> {imposee?.periode ?? periode}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-primary" /> {forum.lieu}
            </span>
          </p>
        </div>
      </section>
      <div className="relative rounded-b-2xl border border-t-0 border-gray-200 bg-white p-6 shadow-sm md:p-10">
        <FormulaireInscription code={code ?? ""} formations={formations} formationImposee={imposee} />
      </div>
    </Cadre>
  );
}
