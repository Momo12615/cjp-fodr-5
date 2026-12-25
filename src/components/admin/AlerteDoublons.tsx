import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { nomComplet } from "@/lib/candidats";
import type { InscritAComparer } from "@/lib/regles-inscriptions";
import { formaterTelephone } from "@/lib/telephone";

/** Inscrits de l'édition en cours qui portent le même nom sous plusieurs fiches. */
export function AlerteDoublons({ groupes, edition }: { groupes: InscritAComparer[][]; edition: string }) {
  if (groupes.length === 0) return null;
  const n = groupes.length;
  return (
    <details open={n <= 3} className="rounded-2xl border border-orange-200 bg-orange-50 px-5 py-4 text-sm text-orange-900">
      <summary className="cursor-pointer font-bold">
        <TriangleAlert size={16} className="mr-1.5 inline -translate-y-px text-orange-600" aria-hidden="true" />
        {n} nom{n > 1 ? "s" : ""} inscrit{n > 1 ? "s" : ""} plusieurs fois au {edition}
      </summary>
      <p className="mt-2 text-[13px] text-orange-900/75">
        C&apos;est peut-être la même personne avec un autre numéro, ou deux personnes qui ont le même nom. Vérifiez avant de supprimer.
      </p>
      <ul className="mt-3 flex flex-col gap-3">
        {groupes.map((g) => (
          <li key={g[0].candidatId} className="rounded-xl bg-white px-4 py-3">
            <ul className="flex flex-col gap-2">
              {g.map((i) => (
                <li key={`${i.candidatId}-${i.formation}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13px] text-black/65">
                  <Link href={`/admin/candidats/${i.candidatId}`} className="font-bold text-black underline-offset-2 hover:text-primary hover:underline">
                    {nomComplet(i.prenom, i.nom)}
                  </Link>
                  <span className="whitespace-nowrap">{formaterTelephone(i.telephone) || "Sans numéro"}</span>
                  <span>{i.formation}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}
