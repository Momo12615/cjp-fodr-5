import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronRight, Plus } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Tableau de bord" };
export const instant = false;

export default async function TableauDeBord() {
  await exigerAdmin();

  const [formations, ouvertes, candidats, enAttente, certificats, usage, recentes] = await Promise.all([
    prisma.formation.count(),
    prisma.formation.count({ where: { inscriptionsOuvertes: true } }),
    prisma.candidat.count(),
    prisma.inscription.count({ where: { statut: "EN_ATTENTE" } }),
    prisma.certificat.count({ where: { revoque: false } }),
    prisma.certificat.aggregate({ _sum: { telechargements: true, verifications: true } }),
    prisma.formation.findMany({
      orderBy: [{ dateDebut: "desc" }, { titre: "asc" }],
      take: 6,
      select: { id: true, titre: true, dateDebut: true, dateFin: true, evenement: true, inscriptionsOuvertes: true, _count: { select: { inscriptions: true } } },
    }),
  ]);

  const stats = [
    { libelle: "Formations", valeur: formations },
    { libelle: "Inscriptions ouvertes", valeur: ouvertes, pastille: ouvertes > 0 ? "En cours" : undefined },
    { libelle: "Candidats", valeur: candidats },
    { libelle: "Inscriptions en attente", valeur: enAttente, pastille: enAttente > 0 ? "À traiter" : undefined },
    { libelle: "Certificats délivrés", valeur: certificats },
    { libelle: "Téléchargements", valeur: usage._sum.telechargements ?? 0 },
    { libelle: "Vérifications", valeur: usage._sum.verifications ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <div key={s.libelle} className="flex min-h-[88px] flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{s.libelle}</span>
            <div className="mt-2 flex items-end justify-between gap-2">
              <span className="text-[28px] font-black leading-none tracking-tight text-slate-900">{s.valeur}</span>
              {s.pastille && <span className={`${styles.pastille} ${styles.pastilleOrange}`}>{s.pastille}</span>}
            </div>
          </div>
        ))}
      </div>

      <section className={styles.carte}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={`${styles.titreCarte} italic`}>Formations récentes</h2>
            <p className={styles.sousTitreCarte}>Les six dernières par date de début</p>
          </div>
          <Link href="/admin/formations/nouvelle" className={styles.boutonPrincipal}>
            <Plus size={16} strokeWidth={3} /> Nouvelle formation
          </Link>
        </div>

        {recentes.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
            Aucune formation pour l’instant.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {recentes.map((f) => (
              <li key={f.id}>
                <Link
                  href={`/admin/formations/${f.id}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 hover:border-primary/40 hover:bg-white"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-slate-800">{f.titre}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                      <CalendarDays size={12} />
                      {formaterPeriode(f.dateDebut, f.dateFin)}
                      {f.evenement && ` · ${f.evenement}`}
                      {` · ${f._count.inscriptions} inscrit${f._count.inscriptions > 1 ? "s" : ""}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`${styles.pastille} ${f.inscriptionsOuvertes ? styles.pastilleSucces : styles.pastilleNeutre}`}>
                      {f.inscriptionsOuvertes ? "Ouvertes" : "Fermées"}
                    </span>
                    <ChevronRight size={18} className="text-slate-300 group-hover:text-primary" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
