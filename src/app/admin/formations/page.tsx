import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Pencil, Plus } from "lucide-react";

import { BoutonSupprimerLigne } from "@/components/admin/BoutonSupprimerLigne";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { CHAMPS_EDITION, editionEnCoursDirecte, versEdition } from "@/lib/editions";
import { versIso, type SaisieFormation } from "@/lib/formations";
import type { Edition } from "@/lib/regles-editions";

import { ActionsFormation } from "./[id]/ActionsFormation";
import { creerFormation, modifierFormation, supprimerFormation, supprimerFormationForce } from "./actions";
import { consequencesSuppression } from "./consequences";
import { FenetreFormation } from "./FenetreFormation";
import { FormulaireFormation } from "./FormulaireFormation";

export const metadata: Metadata = { title: "Formations" };
export const instant = false;

/** Nouvelle formation : dates, code et lieu de l'édition choisie, modifiables. */
function nouvelleFormation(forum: Edition): SaisieFormation {
  return {
    titre: "",
    description: "",
    dateDebut: forum.debut,
    dateFin: forum.fin,
    evenement: forum.code,
    lieu: forum.lieu,
    capacite: "",
    inscriptionsOuvertes: false,
  };
}

const MESSAGES: Record<string, string> = {
  cree: "Formation créée.",
  modifiee: "Modifications enregistrées.",
  supprimee: "Formation supprimée.",
};

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function ListeFormations({ searchParams }: PageProps<"/admin/formations">) {
  const superAdmin = (await exigerAdmin()).role === "SUPER_ADMIN";
  const p = await searchParams;
  const nouvelle = un(p.nouvelle) === "1";
  const aModifier = un(p.modifier);
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  const [formations, edition, formateurs, certificatsEdition, certificatsParFormation, enCours, lignesEditions] = await Promise.all([
    prisma.formation.findMany({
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
    }),
    aModifier
      ? prisma.formation.findUnique({
          where: { id: aModifier },
          include: { _count: { select: { inscriptions: true } }, formateurs: { select: { id: true } } },
        })
      : null,
    nouvelle || aModifier
      ? prisma.formateur.findMany({ orderBy: [{ ordre: "asc" }, { createdAt: "asc" }], select: { id: true, nom: true, specialite: true } })
      : [],
    aModifier ? prisma.certificat.count({ where: { inscription: { formationId: aModifier } } }) : 0,
    prisma.inscription.groupBy({ by: ["formationId"], where: { certificat: { isNot: null } }, _count: { _all: true } }),
    editionEnCoursDirecte(),
    prisma.edition.findMany({ orderBy: { debut: "desc" }, select: CHAMPS_EDITION }),
  ]);
  const editions = lignesEditions.map(versEdition);
  const codes = editions.map((e) => e.code);
  // « ?edition=FODR-6 » (onglet Éditions) : formation préparée pour cette édition.
  const forum = editions.find((e) => e.code === un(p.edition)) ?? enCours;
  const certificatsDe = new Map(certificatsParFormation.map((g) => [g.formationId, g._count._all]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black">
            FORMATIONS <span className="font-light italic text-primary">CJP</span>
          </h2>
          <p className="mt-1 text-sm text-black/50">
            {formations.length} formation{formations.length > 1 ? "s" : ""}
          </p>
        </div>
        <Link href="/admin/formations?nouvelle=1" scroll={false} className={styles.boutonPrincipal}>
          <Plus size={16} strokeWidth={3} /> Nouvelle formation
        </Link>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      <section className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
        {formations.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] text-black/30">
              <GraduationCap size={22} />
            </span>
            <p className="text-sm text-black/50">Aucune formation pour l&apos;instant.</p>
            <Link href="/admin/formations?nouvelle=1" scroll={false} className="text-[13px] font-bold text-primary hover:underline">
              Créer la première formation
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-black/[0.02] text-[10px] uppercase tracking-[0.15em] text-black/45">
                <tr>
                  <th className="px-6 py-3 font-bold">Formation</th>
                  <th className="px-3 py-3 font-bold">Dates</th>
                  <th className="px-3 py-3 font-bold">Inscrits</th>
                  <th className="px-3 py-3 font-bold">Inscriptions</th>
                  <th className="px-6 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {formations.map((f) => (
                  <tr key={f.id} className="group hover:bg-primary/[0.03]">
                    <td className="max-w-md px-6 py-3.5">
                      <Link
                        href={`/admin/formations?modifier=${f.id}`}
                        scroll={false}
                        className="font-semibold text-black group-hover:text-primary"
                      >
                        {f.titre}
                      </Link>
                      {f.evenement && <p className="text-[12px] text-black/45">{f.evenement}</p>}
                      {f.inscriptionsOuvertes && f.evenement && f.evenement !== enCours.code && codes.includes(f.evenement) && (
                        <p className="text-[12px] text-orange-700">Non proposée au public : l&apos;édition en cours est {enCours.code}.</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-black/70">{formaterPeriode(f.dateDebut, f.dateFin)}</td>
                    <td className="px-3 py-3.5 tabular-nums">
                      <span className="font-bold text-black">{f._count.inscriptions}</span>
                      {f.capacite && <span className="text-black/40"> / {f.capacite}</span>}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className={`${styles.pastille} ${f.inscriptionsOuvertes ? styles.pastilleSucces : styles.pastilleNeutre}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${f.inscriptionsOuvertes ? "bg-green-500" : "bg-slate-400"}`} />
                        {f.inscriptionsOuvertes ? "Ouvertes" : "Fermées"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/formations?modifier=${f.id}`}
                        scroll={false}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-black/60 hover:bg-primary hover:text-black"
                        aria-label={`Modifier ${f.titre}`}
                      >
                        <Pencil size={14} /> Modifier
                      </Link>
                      <BoutonSupprimerLigne
                        nom={f.titre}
                        messageSimple={`« ${f.titre} » sera supprimée définitivement.`}
                        supprimer={supprimerFormation.bind(null, f.id)}
                        bloque={!superAdmin && f._count.inscriptions > 0 ? "Des inscrits : seul un super-admin peut la supprimer" : undefined}
                        forcee={
                          f._count.inscriptions > 0
                            ? {
                                attendu: f.titre,
                                consequences: consequencesSuppression(f.titre, f._count.inscriptions, certificatsDe.get(f.id) ?? 0),
                                action: supprimerFormationForce.bind(null, f.id),
                              }
                            : undefined
                        }
                      />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {nouvelle && (
        <FenetreFormation titre="Nouvelle formation" sousTitre={`${forum.code} · ${forum.lieu}`}>
          <FormulaireFormation action={creerFormation} initiale={nouvelleFormation(forum)} editions={codes} formateurs={formateurs} libelleBouton="Créer la formation" />
        </FenetreFormation>
      )}

      {edition && (
        <FenetreFormation titre="Modifier la formation" sousTitre={edition.titre}>
          <div className="flex flex-col gap-6">
            <FormulaireFormation
              // Remonte le formulaire si la formation change (ex. ouverture des inscriptions)
              key={edition.updatedAt.toISOString()}
              action={modifierFormation.bind(null, edition.id)}
              editions={codes}
              initiale={{
                titre: edition.titre,
                description: edition.description ?? "",
                dateDebut: versIso(edition.dateDebut),
                dateFin: versIso(edition.dateFin),
                evenement: edition.evenement ?? "",
                lieu: edition.lieu ?? "",
                capacite: edition.capacite?.toString() ?? "",
                inscriptionsOuvertes: edition.inscriptionsOuvertes,
              }}
              formateurs={formateurs}
              formateursChoisis={edition.formateurs.map((f) => f.id)}
              certificats={certificatsEdition}
              libelleBouton="Enregistrer"
            />
            <ActionsFormation
              id={edition.id}
              titre={edition.titre}
              ouvertes={edition.inscriptionsOuvertes}
              inscrits={edition._count.inscriptions}
              superAdmin={superAdmin}
              certificats={certificatsEdition}
            />
          </div>
        </FenetreFormation>
      )}
    </div>
  );
}
