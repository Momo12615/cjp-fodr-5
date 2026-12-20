import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Formations" };
export const instant = false;

export default async function ListeFormations() {
  await exigerAdmin();

  const formations = await prisma.formation.findMany({
    orderBy: [{ dateDebut: "desc" }, { titre: "asc" }],
    select: {
      id: true,
      titre: true,
      dateDebut: true,
      dateFin: true,
      evenement: true,
      capacite: true,
      inscriptionsOuvertes: true,
      _count: { select: { inscriptions: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black">
            FORMATIONS <span className="font-light italic text-primary">CJP</span>
          </h2>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.4em] text-black/50">
            {formations.length} formation{formations.length > 1 ? "s" : ""}
          </p>
        </div>
        <Link href="/admin/formations/nouvelle" className={styles.boutonPrincipal}>
          <Plus size={16} strokeWidth={3} /> Nouvelle formation
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {formations.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-gray-400">
            Aucune formation. Créez la première, ou lancez <code className="rounded bg-gray-100 px-1.5">npm run db:seed</code>{" "}
            pour importer la liste actuelle.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={styles.enteteTableau}>
                <tr>
                  <th className={styles.celluleEntete}>Formation</th>
                  <th className={styles.celluleEntete}>Dates</th>
                  <th className={styles.celluleEntete}>Inscrits</th>
                  <th className={styles.celluleEntete}>Inscriptions</th>
                  <th className={`${styles.celluleEntete} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {formations.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50/60">
                    <td className={`${styles.cellule} max-w-md`}>
                      <Link href={`/admin/formations/${f.id}`} className="font-bold text-gray-900 hover:text-primary">
                        {f.titre}
                      </Link>
                      {f.evenement && <p className="text-xs font-semibold text-gray-400">{f.evenement}</p>}
                    </td>
                    <td className={`${styles.cellule} whitespace-nowrap`}>{formaterPeriode(f.dateDebut, f.dateFin)}</td>
                    <td className={styles.cellule}>
                      <span className="font-bold text-gray-900">{f._count.inscriptions}</span>
                      {f.capacite && <span className="text-gray-400"> / {f.capacite}</span>}
                    </td>
                    <td className={styles.cellule}>
                      <span className={`${styles.pastille} ${f.inscriptionsOuvertes ? styles.pastilleSucces : styles.pastilleNeutre}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${f.inscriptionsOuvertes ? "bg-green-500" : "bg-slate-400"}`} />
                        {f.inscriptionsOuvertes ? "Ouvertes" : "Fermées"}
                      </span>
                    </td>
                    <td className={`${styles.cellule} text-right`}>
                      <Link
                        href={`/admin/formations/${f.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-primary hover:text-black"
                        aria-label={`Modifier ${f.titre}`}
                      >
                        <Pencil size={14} /> Modifier
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
