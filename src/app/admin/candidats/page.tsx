import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Mail, Phone, Search, Users, X } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { nomComplet, PAR_PAGE, whereCandidats } from "@/lib/candidats";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Candidats" };
export const instant = false;

const nombre = new Intl.NumberFormat("fr-FR");

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function ListeCandidats({ searchParams }: PageProps<"/admin/candidats">) {
  await exigerAdmin();
  const p = await searchParams;
  const q = un(p.q).slice(0, 100);
  const formation = un(p.formation);
  const page = Math.max(1, Number.parseInt(un(p.page), 10) || 1);
  const supprime = un(p.supprime) === "1";

  const where = whereCandidats(q, formation);
  const [total, totalGlobal, avecContact, formations, candidats] = await Promise.all([
    prisma.candidat.count({ where }),
    prisma.candidat.count(),
    prisma.candidat.count({ where: { OR: [{ email: { not: null } }, { telephone: { not: null } }] } }),
    prisma.formation.findMany({
      orderBy: [{ evenement: "desc" }, { titre: "asc" }],
      select: { id: true, titre: true, evenement: true },
    }),
    prisma.candidat.findMany({
      where,
      orderBy: [{ nom: "asc" }, { prenom: "asc" }],
      skip: (page - 1) * PAR_PAGE,
      take: PAR_PAGE,
      select: {
        id: true,
        prenom: true,
        nom: true,
        email: true,
        telephone: true,
        inscriptions: {
          orderBy: { createdAt: "asc" },
          select: {
            formation: { select: { titre: true, evenement: true } },
            certificat: { select: { code: true, revoque: true } },
          },
        },
      },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lien = (changes: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const valeurs = { q, formation, page: String(page), ...changes };
    for (const [k, v] of Object.entries(valeurs)) if (v && !(k === "page" && String(v) === "1")) u.set(k, String(v));
    const s = u.toString();
    return s ? `/admin/candidats?${s}` : "/admin/candidats";
  };
  const exportUrl = `/admin/candidats/export${(() => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (formation) u.set("formation", formation);
    const s = u.toString();
    return s ? `?${s}` : "";
  })()}`;
  const filtre = q || formation;

  const editions = new Map<string, typeof formations>();
  for (const f of formations) {
    const cle = f.evenement ?? "Hors édition";
    editions.set(cle, [...(editions.get(cle) ?? []), f]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black">
            CANDIDATS <span className="font-light italic text-primary">CJP</span>
          </h2>
          <p className="mt-1 text-sm text-black/50">
            {nombre.format(totalGlobal)} participants · {nombre.format(avecContact)} avec un contact
          </p>
        </div>
        <a href={exportUrl} className={styles.boutonSecondaire} download>
          <Download size={15} /> Exporter {filtre ? "la sélection" : "tout"} (CSV)
        </a>
      </div>

      {supprime && <p className={styles.alerteSucces}>Le candidat a été supprimé.</p>}

      {/* Recherche et filtre (formulaire GET : l'URL garde l'état) */}
      <form className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher un candidat</span>
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/30" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Nom, prénom, e-mail ou téléphone…"
            className={`${styles.champ} ${styles.champAvecIcone}`}
          />
        </label>
        <label className="md:w-80">
          <span className="sr-only">Formation</span>
          <select name="formation" defaultValue={formation} className={styles.champ}>
            <option value="">Toutes les formations</option>
            {[...editions].map(([ed, liste]) => (
              <optgroup key={ed} label={ed}>
                {liste.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.titre}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className={styles.boutonPrincipal}>
            Filtrer
          </button>
          {filtre && (
            <Link href="/admin/candidats" className={styles.boutonSecondaire} aria-label="Effacer les filtres">
              <X size={15} />
            </Link>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
          <p className="text-sm font-bold text-black">
            {nombre.format(total)} résultat{total > 1 ? "s" : ""}
            {filtre && <span className="font-normal text-black/45"> pour cette recherche</span>}
          </p>
          {pages > 1 && (
            <p className="text-[12px] text-black/45">
              Page {page} sur {pages}
            </p>
          )}
        </div>

        {candidats.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] text-black/30">
              <Users size={22} />
            </span>
            <p className="text-sm text-black/50">Aucun candidat ne correspond.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-black/[0.02] text-[10px] uppercase tracking-[0.15em] text-black/45">
                <tr>
                  <th className="px-6 py-3 font-bold">Candidat</th>
                  <th className="px-3 py-3 font-bold">Contact</th>
                  <th className="px-3 py-3 font-bold">Formations</th>
                  <th className="px-6 py-3 text-right font-bold">Certificats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {candidats.map((c) => {
                  const nom = nomComplet(c.prenom, c.nom);
                  const certifs = c.inscriptions.filter((i) => i.certificat && !i.certificat.revoque).length;
                  const initiales = nom
                    .split(" ")
                    .slice(0, 2)
                    .map((m) => m[0])
                    .join("");
                  return (
                    <tr key={c.id} className="group hover:bg-primary/[0.03]">
                      <td className="px-6 py-3.5">
                        <Link href={`/admin/candidats/${c.id}`} className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[12px] font-bold text-primary">
                            {initiales}
                          </span>
                          <span className="font-semibold text-black group-hover:text-primary">{nom}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3.5 text-[13px] text-black/60">
                        {c.email || c.telephone ? (
                          <span className="flex flex-col gap-0.5">
                            {c.email && (
                              <span className="flex items-center gap-1.5">
                                <Mail size={13} className="text-black/30" /> {c.email}
                              </span>
                            )}
                            {c.telephone && (
                              <span className="flex items-center gap-1.5">
                                <Phone size={13} className="text-black/30" /> {c.telephone}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-black/25">—</span>
                        )}
                      </td>
                      <td className="max-w-[360px] px-3 py-3.5">
                        <span className="flex flex-wrap gap-1.5">
                          {c.inscriptions.slice(0, 2).map((i) => (
                            <span
                              key={i.formation.titre}
                              title={i.formation.titre}
                              className="max-w-[220px] truncate rounded-full bg-black/[0.04] px-2.5 py-1 text-[11px] font-semibold text-black/60"
                            >
                              {i.formation.titre}
                            </span>
                          ))}
                          {c.inscriptions.length > 2 && (
                            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">
                              +{c.inscriptions.length - 2}
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={`${styles.pastille} ${certifs > 0 ? styles.pastilleSucces : styles.pastilleNeutre}`}
                        >
                          {certifs}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <nav className="flex items-center justify-between border-t border-black/5 px-6 py-3" aria-label="Pagination">
            {page > 1 ? (
              <Link href={lien({ page: page - 1 })} className="inline-flex items-center gap-1 text-[13px] font-bold text-black/60 hover:text-primary">
                <ChevronLeft size={16} /> Précédent
              </Link>
            ) : (
              <span />
            )}
            <span className="text-[12px] text-black/45">
              {nombre.format((page - 1) * PAR_PAGE + 1)}–{nombre.format(Math.min(page * PAR_PAGE, total))} sur{" "}
              {nombre.format(total)}
            </span>
            {page < pages ? (
              <Link href={lien({ page: page + 1 })} className="inline-flex items-center gap-1 text-[13px] font-bold text-black/60 hover:text-primary">
                Suivant <ChevronRight size={16} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
