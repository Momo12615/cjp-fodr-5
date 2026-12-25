import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import QRCode from "qrcode";
import { ChevronLeft, ChevronRight, Download, Link2, Phone, Search, UserPlus, Users, X } from "lucide-react";

import { AlerteDoublons } from "@/components/admin/AlerteDoublons";
import type { LienAffiche } from "@/components/admin/CarteLien";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { LICENCES, nomComplet, PAR_PAGE, SEXES, whereCandidats, type FiltresCandidats } from "@/lib/candidats";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { editionEnCoursDirecte } from "@/lib/editions";
import { doublonsEdition, formationsAuChoix } from "@/lib/inscriptions";
import { etatLien, messagePartage } from "@/lib/liens";
import { origineSite } from "@/lib/origine";
import { DEPARTEMENTS } from "@/lib/site";
import { formaterTelephone } from "@/lib/telephone";

import { ActionsCandidat } from "./ActionsCandidat";
import { FenetreInscription, FenetreLiens } from "./FenetresCandidats";

export const metadata: Metadata = { title: "Candidats" };
export const instant = false;

const nombre = new Intl.NumberFormat("fr-FR");

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

/** Liens d'inscription avec leurs adresses, messages de partage et QR codes. */
async function chargerLiens(origine: string, maintenant: number): Promise<LienAffiche[]> {
  const liens = await prisma.lienInscription.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      libelle: true,
      actif: true,
      expireLe: true,
      visites: true,
      formation: { select: { titre: true } },
      _count: { select: { inscriptions: true } },
    },
  });
  const forum = await editionEnCoursDirecte();
  const debut = new Date(`${forum.debut}T00:00:00Z`);
  const fin = new Date(`${forum.fin}T00:00:00Z`);
  const evenement = { code: forum.code, periode: formaterPeriode(debut, fin), lieu: forum.lieu };
  return Promise.all(
    liens.map(async (l) => {
      const url = `${origine}/inscription/${l.code}`;
      return {
        id: l.id,
        libelle: l.libelle,
        url,
        cible: l.formation?.titre ?? "Toutes les formations ouvertes",
        etat: etatLien(l, maintenant),
        expire: l.expireLe ? l.expireLe.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null,
        visites: l.visites,
        inscriptions: l._count.inscriptions,
        message: messagePartage(url, evenement, l.formation?.titre),
        qrSvg: await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
      };
    }),
  );
}

export default async function ListeCandidats({ searchParams }: PageProps<"/admin/candidats">) {
  await exigerAdmin();
  const p = await searchParams;
  const filtres: FiltresCandidats = {
    q: un(p.q).slice(0, 100),
    formation: un(p.formation),
    sexe: un(p.sexe),
    licence: un(p.licence),
    departement: un(p.departement),
  };
  const page = Math.max(1, Number.parseInt(un(p.page), 10) || 1);
  const supprime = un(p.supprime) === "1";
  const fenetreInscription = un(p.inscrire) === "1";
  const fenetreLiens = un(p.liens) === "1";

  const where = whereCandidats(filtres);
  const enCours = await editionEnCoursDirecte();
  const [total, totalGlobal, filles, formations, candidats, choix, doublons] = await Promise.all([
    prisma.candidat.count({ where }),
    prisma.candidat.count(),
    prisma.candidat.count({ where: { sexe: "F" } }),
    prisma.formation.findMany({
      orderBy: [{ evenement: "desc" }, { titre: "asc" }],
      select: { id: true, titre: true, evenement: true },
    }),
    prisma.candidat.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAR_PAGE,
      take: PAR_PAGE,
      select: {
        id: true,
        prenom: true,
        nom: true,
        sexe: true,
        telephone: true,
        licence: true,
        departement: true,
        inscriptions: {
          orderBy: { createdAt: "desc" },
          select: {
            formation: { select: { titre: true } },
            certificat: { select: { revoque: true } },
          },
        },
      },
    }),
    fenetreInscription || fenetreLiens ? formationsAuChoix(false) : Promise.resolve([]),
    doublonsEdition(enCours.code),
  ]);

  let liens: LienAffiche[] = [];
  let urlGenerale = "";
  if (fenetreLiens) {
    const [origine, maintenant] = await Promise.all([origineSite(), heureRequete()]);
    urlGenerale = `${origine}/inscription`;
    liens = await chargerLiens(origine, maintenant);
  }

  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const requete = (changes: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const valeurs: Record<string, string | number | undefined> = { ...filtres, page: String(page), ...changes };
    for (const [k, v] of Object.entries(valeurs)) if (v && !(k === "page" && String(v) === "1")) u.set(k, String(v));
    return u.toString();
  };
  const lien = (changes: Record<string, string | number | undefined>) => {
    const s = requete(changes);
    return s ? `/admin/candidats?${s}` : "/admin/candidats";
  };
  const exportUrl = `/admin/candidats/export${(() => {
    const s = requete({ page: undefined });
    return s ? `?${s}` : "";
  })()}`;
  const filtre = Object.values(filtres).some(Boolean);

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
            {nombre.format(totalGlobal)} candidat{totalGlobal > 1 ? "s" : ""}
            {totalGlobal > 0 && ` · ${nombre.format(filles)} fille${filles > 1 ? "s" : ""}, ${nombre.format(totalGlobal - filles)} garçon${totalGlobal - filles > 1 ? "s" : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/candidats?liens=1" scroll={false} className={styles.boutonSecondaire}>
            <Link2 size={15} /> Lien d&apos;inscription
          </Link>
          <Link href="/admin/candidats?inscrire=1" scroll={false} className={styles.boutonPrincipal}>
            <UserPlus size={15} /> Inscrire un candidat
          </Link>
        </div>
      </div>

      {supprime && <NotificationDepuisUrl titre="Candidat supprimé" parametres={["supprime"]} />}

      <AlerteDoublons groupes={doublons} edition={enCours.code} />

      {/* Recherche et filtres (formulaire GET : l'URL garde l'état) */}
      <form className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Rechercher un candidat</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/30" />
            <input
              type="search"
              name="q"
              defaultValue={filtres.q}
              placeholder="Nom, prénom, e-mail ou téléphone…"
              className={`${styles.champ} ${styles.champAvecIcone}`}
            />
          </label>
          <label className="md:w-80">
            <span className="sr-only">Formation</span>
            <select name="formation" defaultValue={filtres.formation} className={styles.champ}>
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
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <select name="sexe" defaultValue={filtres.sexe} className={`${styles.champ} md:w-44`} aria-label="Sexe">
            <option value="">Sexe : tous</option>
            {Object.entries(SEXES).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
          <select name="licence" defaultValue={filtres.licence} className={`${styles.champ} md:w-44`} aria-label="Licence">
            <option value="">Licence : toutes</option>
            {LICENCES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select name="departement" defaultValue={filtres.departement} className={`${styles.champ} md:flex-1`} aria-label="Département">
            <option value="">Département : tous</option>
            {DEPARTEMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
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
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-6 py-4">
          <p className="text-sm font-bold text-black">
            {nombre.format(total)} résultat{total > 1 ? "s" : ""}
            {filtre && <span className="font-normal text-black/45"> pour ces filtres</span>}
          </p>
          <a href={exportUrl} className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline" download>
            <Download size={14} /> Exporter {filtre ? "la sélection" : "tout"} (CSV)
          </a>
        </div>

        {candidats.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] text-black/30">
              <Users size={22} />
            </span>
            <p className="text-sm text-black/50">{filtre ? "Aucun candidat ne correspond." : "Aucun candidat pour l'instant."}</p>
            {!filtre && (
              <p className="text-[13px] text-black/45">
                <Link href="/admin/candidats?inscrire=1" scroll={false} className="font-bold text-primary hover:underline">
                  Inscrire un candidat
                </Link>{" "}
                ou{" "}
                <Link href="/admin/candidats?liens=1" scroll={false} className="font-bold text-primary hover:underline">
                  générer un lien d&apos;inscription
                </Link>{" "}
                à partager.
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-black/[0.02] text-[10px] uppercase tracking-[0.15em] text-black/45">
                <tr>
                  <th className="px-6 py-3 font-bold">Candidat</th>
                  <th className="px-3 py-3 font-bold">Téléphone</th>
                  <th className="px-3 py-3 font-bold">Études</th>
                  <th className="px-3 py-3 font-bold">Formation</th>
                  <th className="px-3 py-3 text-right font-bold">Certificats</th>
                  <th className="px-6 py-3 text-right font-bold">Actions</th>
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
                          <span>
                            <span className="block font-semibold text-black group-hover:text-primary">{nom}</span>
                            {c.sexe && <span className="text-[12px] text-black/45">{SEXES[c.sexe]}</span>}
                          </span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[13px] text-black/65">
                        {c.telephone ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone size={13} className="text-black/30" /> {formaterTelephone(c.telephone)}
                          </span>
                        ) : (
                          <span className="text-black/25">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-[13px] text-black/65">
                        {c.licence || c.departement ? (
                          <>
                            {c.licence && <span className="mr-1.5 rounded-md bg-black px-1.5 py-0.5 text-[11px] font-bold text-primary">{c.licence}</span>}
                            {c.departement}
                          </>
                        ) : (
                          <span className="text-black/25">—</span>
                        )}
                      </td>
                      <td className="max-w-[300px] px-3 py-3.5">
                        {c.inscriptions[0] ? (
                          <span className="block truncate text-[13px] text-black/70" title={c.inscriptions.map((i) => i.formation.titre).join(" · ")}>
                            {c.inscriptions[0].formation.titre}
                            {c.inscriptions.length > 1 && <span className="ml-1.5 font-bold text-primary">+{c.inscriptions.length - 1}</span>}
                          </span>
                        ) : (
                          <span className="text-black/25">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <span className={`${styles.pastille} ${certifs > 0 ? styles.pastilleSucces : styles.pastilleNeutre}`}>{certifs}</span>
                      </td>
                      <td className="px-6 py-2 text-right">
                        {/* Toute trace de certificat (même révoqué) bloque la suppression simple */}
                        <ActionsCandidat
                          id={c.id}
                          nom={nom}
                          certificats={c.inscriptions.filter((i) => i.certificat).length}
                          inscriptions={c.inscriptions.length}
                        />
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
              {nombre.format((page - 1) * PAR_PAGE + 1)}–{nombre.format(Math.min(page * PAR_PAGE, total))} sur {nombre.format(total)}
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

      {fenetreInscription && <FenetreInscription formations={choix} parDefaut={filtres.formation || undefined} />}
      {fenetreLiens && (
        <FenetreLiens liens={liens} formations={choix} lienCree={un(p.lienCree) === "1"} urlGenerale={urlGenerale} />
      )}
    </div>
  );
}
