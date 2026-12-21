"use client";

import { useSyncExternalStore } from "react";

// Horloge partagée qui avance chaque seconde (aucune valeur côté serveur : pas d'écart d'hydratation).
const abonnes = new Set<() => void>();
let minuterie: ReturnType<typeof setInterval> | null = null;
let maintenant = 0;
function abonner(f: () => void) {
  abonnes.add(f);
  if (!minuterie) {
    maintenant = Date.now();
    minuterie = setInterval(() => {
      maintenant = Date.now();
      abonnes.forEach((g) => g());
    }, 1000);
  }
  return () => {
    abonnes.delete(f);
    if (abonnes.size === 0 && minuterie) {
      clearInterval(minuterie);
      minuterie = null;
    }
  };
}
const lire = () => maintenant || Date.now();

/** Secondes écoulées, mises à jour chaque seconde (null côté serveur). */
export function useMaintenant(): number | null {
  return useSyncExternalStore(abonner, lire, () => null);
}

/**
 * Compte à rebours jusqu'à `cible` (ISO), en jours / heures / minutes / secondes.
 * Entre `cible` et `fin`, affiche `pendant` ; après `fin`, rien.
 */
export function CompteARebours({
  cible,
  libelle,
  fin,
  pendant,
}: {
  cible: string;
  libelle: string;
  fin?: string;
  pendant?: string;
}) {
  const temps = useMaintenant();
  const reste = temps === null ? null : Math.max(0, new Date(cible).getTime() - temps);
  const parties =
    reste === null
      ? null
      : [
          { v: Math.floor(reste / 86_400_000), u: "jours" },
          { v: Math.floor(reste / 3_600_000) % 24, u: "heures" },
          { v: Math.floor(reste / 60_000) % 60, u: "minutes" },
          { v: Math.floor(reste / 1000) % 60, u: "secondes" },
        ];

  if (reste === 0) {
    const enCours = fin && pendant && temps !== null && temps < new Date(fin).getTime();
    return enCours ? (
      <p className="rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-black">{pendant}</p>
    ) : null;
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/50">{libelle}</p>
      <div className="flex gap-3 md:gap-5" role="timer" aria-live="off">
        {(parties ?? [{ u: "jours" }, { u: "heures" }, { u: "minutes" }, { u: "secondes" }]).map((p) => (
          <div
            key={p.u}
            className="flex w-[70px] flex-col items-center rounded-2xl border border-white/10 bg-white/[0.04] py-3 md:w-[92px] md:py-4"
          >
            <span className="text-3xl font-semibold tabular-nums text-white md:text-5xl">
              {"v" in p ? String(p.v).padStart(2, "0") : "--"}
            </span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.25em] text-primary md:text-[10px]">
              {p.u}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
