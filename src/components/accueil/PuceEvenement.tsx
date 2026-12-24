"use client";

import { CalendarDays } from "lucide-react";

import { periodeCourte } from "@/lib/dates";
import type { Edition } from "@/lib/regles-editions";

import { useMaintenant } from "./CompteARebours";

/** Rappel compact dans le héros : « FODR-5 · 7–8 mai 2027 · Université de Labé · J-137 ». */
export function PuceEvenement({ forum }: { forum: Pick<Edition, "code" | "debut" | "fin" | "lieu"> }) {
  const maintenant = useMaintenant();
  const debut = new Date(`${forum.debut}T00:00:00Z`);
  const dernierJour = new Date(`${forum.fin}T00:00:00Z`);
  if (maintenant !== null && maintenant >= dernierJour.getTime() + 86_400_000) return null;
  const jours = maintenant === null ? null : Math.ceil((debut.getTime() - maintenant) / 86_400_000);

  return (
    <a
      href="#evenement"
      className="group inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.04] py-1.5 pl-4 pr-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70 backdrop-blur transition-colors hover:border-primary hover:text-white"
    >
      <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      <span>
        <strong className="text-white">{forum.code}</strong> · {periodeCourte(debut, dernierJour)}
        <span className="hidden sm:inline"> · {forum.lieu}</span>
      </span>
      <span className="rounded-full bg-primary px-3 py-1 text-black tabular-nums">
        {jours === null ? "J-…" : jours > 0 ? `J-${jours}` : "En cours"}
      </span>
    </a>
  );
}
