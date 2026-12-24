import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import QRCode from "qrcode";
import { Link2, Mail, Mic, Phone, Plus } from "lucide-react";

import { OngletsEditions } from "@/components/admin/OngletsEditions";
import type { LienAffiche } from "@/components/admin/CarteLien";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { etatLien, messagePaneliste } from "@/lib/liens";
import { origineSite } from "@/lib/origine";
import { urlPhotoPaneliste } from "@/lib/panelistes";
import type { Edition } from "@/lib/regles-editions";
import { grouperParPanel } from "@/lib/regles-panelistes";
import { choisirEdition } from "@/lib/editions";
import { formaterTelephone } from "@/lib/telephone";

import { AvatarInitiales } from "../formateurs/Composants";
import { ActionsPaneliste, FenetrePaneliste, type PanelisteAdmin } from "./Composants";
import { FenetreLiensPanelistes } from "./FenetreLiens";

export const metadata: Metadata = { title: "Panélistes" };
export const instant = false;

const MESSAGES: Record<string, string> = { ajoute: "Panéliste ajouté", modifie: "Modifications enregistrées" };

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/** Liens de l'édition choisie, avec leurs adresses, messages de partage et QR codes. */
async function chargerLiens(forum: Edition): Promise<LienAffiche[]> {
  await connection();
  const maintenant = Date.now();
  const [origine, liens] = await Promise.all([
    origineSite(),
    prisma.lienPaneliste.findMany({
      where: { evenement: forum.code },
      orderBy: { createdAt: "desc" },
      select: { id: true, code: true, libelle: true, panel: true, actif: true, expireLe: true, visites: true, _count: { select: { panelistes: true } } },
    }),
  ]);
  const periode = formaterPeriode(new Date(`${forum.debut}T00:00:00Z`), new Date(`${forum.fin}T00:00:00Z`));
  return Promise.all(
    liens.map(async (l) => {
      const url = `${origine}/panelistes/${l.code}`;
      return {
        id: l.id,
        libelle: l.libelle,
        url,
        cible: l.panel ?? "Panel au choix de la personne",
        etat: etatLien(l, maintenant),
        expire: l.expireLe ? l.expireLe.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null,
        visites: l.visites,
        inscriptions: l._count.panelistes,
        message: messagePaneliste(url, { code: forum.code, periode, lieu: forum.lieu }, l.panel),
        qrSvg: await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
      };
    }),
  );
}

export default async function PagePanelistes({ searchParams }: PageProps<"/admin/panelistes">) {
  await exigerAdmin();
  const p = await searchParams;

  const [{ enCours, editions, forum }, parEdition] = await Promise.all([
    choisirEdition(un(p.edition)),
    prisma.paneliste.groupBy({ by: ["evenement"], _count: { _all: true } }),
  ]);
  const nombreDe = new Map(parEdition.map((g) => [g.evenement, g._count._all]));
  const adresse = (suite: string) => `/admin/panelistes?edition=${encodeURIComponent(forum.code)}&${suite}`;

  const liste = await prisma.paneliste.findMany({
    where: { evenement: forum.code },
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, fonction: true, bio: true, panel: true, evenement: true, moderateur: true, telephone: true, email: true, aValider: true, visible: true, photoCle: true, updatedAt: true },
  });
  const panelistes: PanelisteAdmin[] = liste.map(({ photoCle, updatedAt, ...x }) => ({
    ...x,
    telephone: formaterTelephone(x.telephone),
    email: x.email ?? "",
    photo: urlPhotoPaneliste({ id: x.id, photoCle, updatedAt }),
  }));
  const groupes = grouperParPanel(panelistes, forum);
  const visibles = panelistes.filter((x) => x.visible).length;

  const aValider = panelistes.filter((x) => x.aValider).length;
  const liens = un(p.liens) === "1" ? await chargerLiens(forum) : null;

  const nouveau = un(p.nouveau) === "1";
  const aModifier = panelistes.find((x) => x.id === un(p.modifier));
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  return (
    <div className="flex flex-col gap-6">
      <OngletsEditions chemin="/admin/panelistes" editions={editions} choisie={forum.code} enCours={enCours.code} nombres={nombreDe} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-black/55">
            <span className="font-bold text-black">{panelistes.length}</span> panéliste{panelistes.length > 1 ? "s" : ""} ·{" "}
            <span className="font-bold text-black">{visibles}</span> visible{visibles > 1 ? "s" : ""} {forum.code === enCours.code ? "sur l'accueil" : `(affichés quand ${forum.code} sera en cours)`}
            {aValider > 0 && <span className="font-bold text-orange-700"> · {aValider} à valider</span>}
          </p>
          <p className="text-[12px] text-black/40">
            Affichés par panel dans « Nos panélistes » ({forum.code}) ; les flèches règlent l&apos;ordre dans le panel. Affiches :{" "}
            <Link href="/admin/flasher?vue=panelistes" className="font-bold text-primary hover:underline">
              Flasher
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={adresse("liens=1")} scroll={false} className={styles.boutonSecondaire}>
            <Link2 size={15} /> Lien d&apos;inscription
          </Link>
          <Link href={adresse("nouveau=1")} scroll={false} className={styles.boutonPrincipal}>
            <Plus size={16} /> Ajouter un panéliste
          </Link>
        </div>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      {panelistes.length === 0 && (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
            <Mic size={24} />
          </span>
          <p className="font-extrabold text-black">Aucun panéliste</p>
          <p className="max-w-sm text-sm text-black/50">
            Ajoutez le nom et le panel de chaque intervenant (fonction, photo et présentation facultatives), ou envoyez-lui un lien pour qu&apos;il remplisse sa fiche : la section
            « Nos panélistes » s&apos;affiche sur l&apos;accueil dès qu&apos;il y en a un visible.
          </p>
        </section>
      )}

      {groupes.map((g) => (
        <section key={`${g.evenement}|${g.panel}`} className="flex flex-col gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{g.evenement}</p>
            <h2 className="font-extrabold text-black">{g.panel}</h2>
            {!forum.panels.includes(g.panel) && (
              <p className="text-[12px] text-orange-700">Ce panel ne figure plus dans le programme : modifiez les fiches pour en choisir un autre.</p>
            )}
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {g.membres.map((f, i) => (
              <li
                key={f.id}
                className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-opacity ${
                  f.aValider ? "border-primary" : f.visible ? "border-black/5" : "border-dashed border-black/15 opacity-60"
                }`}
              >
                <div className="relative flex aspect-[4/3] items-center justify-center bg-black">
                  <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-extrabold text-black">
                    {i + 1}
                  </span>
                  {f.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/panelistes/[id]/photo
                    <img src={f.photo} alt={f.nom} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <AvatarInitiales nom={f.nom} className="h-24 w-24 text-3xl" />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-black">{f.nom}</p>
                    {f.fonction && <p className="truncate text-[12px] text-black/60">{f.fonction}</p>}
                    {f.bio && <p className="mt-1.5 line-clamp-2 text-[12px] text-black/50">{f.bio}</p>}
                    {f.telephone && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-black/50">
                        <Phone size={12} /> {f.telephone}
                      </p>
                    )}
                    {f.email && (
                      <p className="flex min-w-0 items-center gap-1.5 text-[12px] text-black/50">
                        <Mail size={12} className="shrink-0" /> <span className="truncate">{f.email}</span>
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span
                        className={`${styles.pastille} ${f.aValider ? styles.pastilleOrange : f.visible ? styles.pastilleSucces : styles.pastilleNeutre}`}
                      >
                        {f.aValider ? "À valider" : f.visible ? "Visible" : "Masqué"}
                      </span>
                      {f.moderateur && <span className={`${styles.pastille} ${styles.pastilleOrange}`}>Modération</span>}
                    </div>
                  </div>
                  <div className="mt-auto flex justify-end border-t border-black/5 pt-2">
                    <ActionsPaneliste f={f} premier={i === 0} dernier={i === g.membres.length - 1} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {liens && <FenetreLiensPanelistes liens={liens} forum={forum} lienCree={un(p.lienCree) === "1"} />}
      {nouveau && <FenetrePaneliste forum={forum} />}
      {aModifier && <FenetrePaneliste key={aModifier.id} paneliste={aModifier} forum={forum} />}
    </div>
  );
}
