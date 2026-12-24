import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, History, MapPin, Pencil, Plus } from "lucide-react";

import { BoutonSupprimerLigne } from "@/components/admin/BoutonSupprimerLigne";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { CHAMPS_EDITION, editionEnCoursDirecte, versEdition } from "@/lib/editions";
import { estTerminee } from "@/lib/regles-parcours";
import { proposerSuivante, statutEdition } from "@/lib/regles-editions";

import { supprimerEdition } from "./actions";
import { BoutonMettreEnCours, FenetreEdition } from "./Composants";
import { FenetreBilan } from "./FenetreBilan";

export const metadata: Metadata = { title: "Éditions" };
export const instant = false;

const MESSAGES: Record<string, string> = {
  creee: "Édition créée",
  modifiee: "Modifications enregistrées",
  supprimee: "Édition supprimée",
};

const STATUTS = {
  "en-cours": { texte: "En cours", classe: styles.pastilleSucces },
  "a-venir": { texte: "En préparation", classe: styles.pastilleOrange },
  passee: { texte: "Passée", classe: styles.pastilleNeutre },
};

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function PageEditions({ searchParams }: PageProps<"/admin/editions">) {
  await exigerAdmin();
  await connection();
  const p = await searchParams;
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const [enCours, lignes, formations, panelistes, liens, comite, certificats] = await Promise.all([
    editionEnCoursDirecte(),
    prisma.edition.findMany({ orderBy: { debut: "desc" }, select: { id: true, ...CHAMPS_EDITION, participants: true, citation: true, citationAuteur: true, photos: { orderBy: { createdAt: "asc" }, select: { id: true } } } }),
    prisma.formation.groupBy({ by: ["evenement"], _count: { _all: true } }),
    prisma.paneliste.groupBy({ by: ["evenement"], _count: { _all: true } }),
    prisma.lienPaneliste.groupBy({ by: ["evenement"], _count: { _all: true } }),
    prisma.membreComite.groupBy({ by: ["evenement"], _count: { _all: true } }),
    prisma.certificat.groupBy({ by: ["evenement"], _count: { _all: true } }),
  ]);
  const nombre = (groupes: { evenement: string | null; _count: { _all: number } }[], code: string) =>
    groupes.find((g) => g.evenement === code)?._count._all ?? 0;
  const editions = lignes.map((l) => ({
    id: l.id,
    ...versEdition(l),
    formations: nombre(formations, l.code),
    panelistes: nombre(panelistes, l.code),
    comite: nombre(comite, l.code),
    certificats: nombre(certificats, l.code),
    liens: nombre(liens, l.code),
  }));
  const aModifier = editions.find((e) => e.id === un(p.modifier));
  const bilan = lignes.find((l) => l.id === un(p.bilan));
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-sm text-black/55">
          L&apos;édition <span className="font-bold text-black">en cours</span> est celle du site : accueil, compte à rebours,
          inscriptions, panélistes, comité et textes des affiches. Préparez la suivante ici, puis mettez-la en cours le moment venu.
        </p>
        <Link href="/admin/editions?nouvelle=1" scroll={false} className={styles.boutonPrincipal}>
          <Plus size={16} /> Nouvelle édition
        </Link>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      {editions.length === 0 && (
        <p className="rounded-2xl border border-dashed border-black/10 bg-white px-6 py-12 text-center text-sm text-black/50">
          Aucune édition enregistrée : le site affiche {enCours.code} (valeurs par défaut).
        </p>
      )}

      <ul className="grid gap-4 xl:grid-cols-2">
        {editions.map((e) => {
          const statut = statutEdition(e, enCours.code, aujourdhui);
          const code = encodeURIComponent(e.code);
          return (
            <li
              key={e.id}
              className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm ${statut === "en-cours" ? "border-primary" : "border-black/5"}`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-extrabold tracking-tight text-black">{e.code}</h2>
                  <span className={`${styles.pastille} ${STATUTS[statut].classe}`}>{STATUTS[statut].texte}</span>
                </div>
                <p className="mt-0.5 text-[12px] text-black/50">
                  {e.edition} · {e.nom}
                </p>
                <p className="mt-3 font-bold text-black">{e.theme}</p>
                {e.sousTheme && <p className="mt-0.5 line-clamp-2 text-[13px] italic text-black/50">{e.sousTheme}</p>}
                <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-black/60">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={14} className="text-primary" /> {formaterPeriode(new Date(`${e.debut}T00:00:00Z`), new Date(`${e.fin}T00:00:00Z`))}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-primary" /> {e.lieu}
                  </span>
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-black/45">
                  <History size={13} className="text-primary" />
                  {estTerminee(e, aujourdhui) ? "Affichée dans « Notre parcours »" : "S'ajoutera seule à « Notre parcours » après son dernier jour"}
                </p>
              </div>

              <dl className="grid grid-cols-5 gap-2 text-center">
                {(
                  [
                    ["Panels", e.panels.length],
                    ["Formations", e.formations],
                    ["Panélistes", e.panelistes],
                    ["Comité", e.comite],
                    ["Certificats", e.certificats],
                  ] as const
                ).map(([libelle, valeur]) => (
                  <div key={libelle} className="flex flex-col-reverse rounded-xl bg-black/[0.03] px-1 py-2">
                    <dt className="text-[10px] text-black/45">{libelle}</dt>
                    <dd className="text-lg font-extrabold tabular-nums text-black">{valeur}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-black/5 pt-3">
                {statut !== "en-cours" && <BoutonMettreEnCours id={e.id} code={e.code} codeActuel={enCours.code} />}
                <Link href={`/admin/panelistes?edition=${code}`} className="rounded-full px-3 py-2 text-[12px] font-bold text-black/60 hover:bg-black/5 hover:text-black">
                  Panélistes
                </Link>
                <Link href={`/admin/comite?edition=${code}`} className="rounded-full px-3 py-2 text-[12px] font-bold text-black/60 hover:bg-black/5 hover:text-black">
                  Comité
                </Link>
                <Link
                  href={`/admin/editions?bilan=${e.id}`}
                  scroll={false}
                  className="rounded-full px-3 py-2 text-[12px] font-bold text-black/60 hover:bg-black/5 hover:text-black"
                >
                  Bilan
                </Link>
                <Link
                  href={`/admin/formations?nouvelle=1&edition=${code}`}
                  className="rounded-full px-3 py-2 text-[12px] font-bold text-black/60 hover:bg-black/5 hover:text-black"
                >
                  Ajouter une formation
                </Link>
                <span className="ml-auto flex items-center">
                  <Link
                    href={`/admin/editions?modifier=${e.id}`}
                    scroll={false}
                    aria-label={`Modifier ${e.code}`}
                    title="Modifier"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-black/45 hover:bg-black/5 hover:text-black"
                  >
                    <Pencil size={15} />
                  </Link>
                  {statut !== "en-cours" && (
                    <BoutonSupprimerLigne nom={e.code} messageSimple={`« ${e.code} » sera supprimée définitivement.`} supprimer={supprimerEdition.bind(null, e.id)} />
                  )}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {un(p.nouvelle) === "1" && <FenetreEdition initiale={proposerSuivante(editions)} />}
      {bilan && (
        <FenetreBilan
          key={bilan.id}
          id={bilan.id}
          code={bilan.code}
          initiale={{ participants: bilan.participants?.toString() ?? "", citation: bilan.citation, citationAuteur: bilan.citationAuteur }}
          photos={bilan.photos.map((x) => x.id)}
        />
      )}
      {aModifier && (
        <FenetreEdition
          key={aModifier.id}
          id={aModifier.id}
          initiale={versEdition(lignes.find((l) => l.id === aModifier.id)!)}
          codeVerrouille={aModifier.formations + aModifier.panelistes + aModifier.liens + aModifier.comite + aModifier.certificats > 0}
        />
      )}
    </div>
  );
}
