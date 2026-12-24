import type { Metadata } from "next";
import { connection } from "next/server";
import QRCode from "qrcode";
import Link from "next/link";
import { ExternalLink, Handshake, ImagePlus, Link2, Mic, PartyPopper, Presentation } from "lucide-react";

import { EditeurAffiche } from "@/components/affiche/EditeurAffiche";
import { EditeurAfficheBienvenue } from "@/components/affiche/bienvenue/EditeurAfficheBienvenue";
import { EditeurAfficheFormateur, type AffectationAffiche } from "@/components/affiche/formateur/EditeurAfficheFormateur";
import { EditeurAffichePartenaire, type PartenaireAffiche } from "@/components/affiche/partenaire/EditeurAffichePartenaire";
import { datesAffiche, estModeleAffiche, evenementAffiche, messageAffiche, MODELES_AFFICHE, ROLES_AFFICHE } from "@/lib/affiche";
import { isoJour } from "@/lib/afficheFormateur";
import { joursEvenement, titreEdition } from "@/lib/affichePartenaire";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { urlPhotoFormateur } from "@/lib/formateurs";
import { etatLien } from "@/lib/liens";
import { origineSite } from "@/lib/origine";
import { urlPhotoPaneliste } from "@/lib/panelistes";
import { partenairesPublics, urlLogo } from "@/lib/partenaires";
import type { Edition } from "@/lib/regles-editions";
import { grouperParPanel } from "@/lib/regles-panelistes";
import { editionEnCoursDirecte } from "@/lib/editions";

import { CarteLienFlasher, FormulaireLienFlasher, type LienFlasherAdmin } from "./Composants";

export const metadata: Metadata = { title: "Flasher" };
export const instant = false;

async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

async function chargerLiens(origine: string, maintenant: number, forum: Edition): Promise<LienFlasherAdmin[]> {
  const liens = await prisma.lienFlasher.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, code: true, libelle: true, role: true, modele: true, actif: true, expireLe: true, visites: true, telechargements: true },
  });
  const periode = formaterPeriode(new Date(`${forum.debut}T00:00:00Z`), new Date(`${forum.fin}T00:00:00Z`));
  const evenement = { code: forum.code, periode, lieu: forum.lieu };
  return Promise.all(
    liens.map(async (l) => {
      const url = `${origine}/affiche/${l.code}`;
      return {
        id: l.id,
        libelle: l.libelle,
        url,
        role: l.role ? ROLES_AFFICHE[l.role].famille : null,
        modele: l.modele && estModeleAffiche(l.modele) ? MODELES_AFFICHE[l.modele].nom : null,
        etat: etatLien(l, maintenant),
        expire: l.expireLe ? l.expireLe.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null,
        visites: l.visites,
        telechargements: l.telechargements,
        message: messageAffiche(url, evenement),
        qrSvg: await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
      };
    }),
  );
}

/** Chaque formateur de chaque formation : une affiche « FORMATION » possible. */
async function chargerAffectations(forum: Edition): Promise<AffectationAffiche[]> {
  const formations = await prisma.formation.findMany({
    where: { formateurs: { some: {} } },
    orderBy: [{ dateDebut: "desc" }, { titre: "asc" }],
    select: {
      id: true,
      titre: true,
      dateDebut: true,
      dateFin: true,
      lieu: true,
      formateurs: {
        orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
        select: { id: true, nom: true, fonction: true, photoCle: true, updatedAt: true },
      },
    },
  });
  return formations.flatMap((f) => {
    const { jours, mois } = datesAffiche(isoJour(f.dateDebut), isoJour(f.dateFin));
    return f.formateurs.map((x) => ({
      cle: `${f.id}:${x.id}`,
      formation: f.titre,
      jours,
      mois,
      lieu: f.lieu ?? forum.lieu,
      nom: x.nom,
      fonction: x.fonction ?? "",
      photo: urlPhotoFormateur(x),
    }));
  });
}

/** Panélistes validés de l'édition en cours (même masqués sur l'accueil) : une affiche « PANEL » pour chacun. */
async function chargerPanelistes(forum: Edition): Promise<AffectationAffiche[]> {
  const liste = await prisma.paneliste.findMany({
    where: { evenement: forum.code, aValider: false },
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, fonction: true, panel: true, evenement: true, moderateur: true, photoCle: true, updatedAt: true },
  });
  const { jours, mois } = datesAffiche(forum.debut, forum.fin);
  return grouperParPanel(liste, forum).flatMap((g) =>
    g.membres.map((x) => ({
      cle: x.id,
      formation: x.panel,
      jours,
      mois,
      lieu: forum.lieu,
      nom: x.nom,
      fonction: x.fonction ?? "",
      photo: urlPhotoPaneliste(x),
      role: x.moderateur ? "Modérateur" : "Panéliste",
    })),
  );
}

/** Tous les partenaires (même masqués sur l'accueil) : une affiche « Partenaire » possible pour chacun. */
async function chargerPartenaires(): Promise<PartenaireAffiche[]> {
  const liste = await prisma.partenaire.findMany({
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, visible: true, updatedAt: true },
  });
  return liste.map((p) => ({ id: p.id, nom: p.nom, visible: p.visible, logo: urlLogo(p) }));
}

const VUES = {
  liens: { libelle: "Liens « J'y serai ! »", Icone: Link2 },
  formateurs: { libelle: "Affiches des formateurs", Icone: Presentation },
  panelistes: { libelle: "Affiches des panélistes", Icone: Mic },
  partenaires: { libelle: "Affiches des partenaires", Icone: Handshake },
  bienvenue: { libelle: "Affiche de bienvenue", Icone: PartyPopper },
  creer: { libelle: "Créer une affiche", Icone: ImagePlus },
} as const;
type Vue = keyof typeof VUES;

function lireVue(v: string | string[] | undefined): Vue {
  const x = Array.isArray(v) ? v[0] : v;
  return x !== undefined && Object.hasOwn(VUES, x) ? (x as Vue) : "liens";
}

export default async function PageFlasher({ searchParams }: PageProps<"/admin/flasher">) {
  await exigerAdmin();
  const p = await searchParams;
  const vue = lireVue(p.vue);
  const [origine, maintenant, forum] = await Promise.all([origineSite(), heureRequete(), editionEnCoursDirecte()]);
  // Seules les données de l'onglet ouvert sont chargées (formateurs et panélistes : leur nombre sert au compteur).
  const [liens, partenaires, affectations, panelistes, tousPartenaires] = await Promise.all([
    vue === "liens" ? chargerLiens(origine, maintenant, forum) : Promise.resolve([] as LienFlasherAdmin[]),
    vue === "formateurs" || vue === "panelistes" || vue === "creer" ? partenairesPublics() : Promise.resolve([]),
    chargerAffectations(forum),
    chargerPanelistes(forum),
    vue === "partenaires" ? chargerPartenaires() : Promise.resolve([] as PartenaireAffiche[]),
  ]);
  const logos = partenaires.map((x) => ({ nom: x.nom, logo: x.logo, largeur: x.largeur, hauteur: x.hauteur }));
  const compteurs: Partial<Record<Vue, number>> = { formateurs: affectations.length, panelistes: panelistes.length };
  const urlGenerale = `${origine}/affiche`;
  const totalTelechargements = liens.reduce((s, l) => s + l.telechargements, 0);

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Sections du Flasher" className="flex flex-wrap gap-2 rounded-2xl border border-black/5 bg-white p-1.5 shadow-sm">
        {(Object.keys(VUES) as Vue[]).map((v) => {
          const { libelle, Icone } = VUES[v];
          const actif = v === vue;
          return (
            <Link
              key={v}
              href={v === "liens" ? "/admin/flasher" : `/admin/flasher?vue=${v}`}
              scroll={false}
              aria-current={actif ? "page" : undefined}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[13px] font-bold transition-colors ${
                actif ? "bg-black text-primary shadow" : "text-black/55 hover:bg-black/5 hover:text-black"
              }`}
            >
              <Icone size={16} />
              {libelle}
              {Boolean(compteurs[v]) && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] ${actif ? "bg-primary text-black" : "bg-black/5 text-black/60"}`}>
                  {compteurs[v]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {vue === "liens" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p className="max-w-3xl text-sm text-black/55">
              Chacun crée son affiche (format story, 3 modèles) avec sa photo, son nom et sa profession. Les logos des
              partenaires visibles sont ajoutés automatiquement.
              {liens.length > 0 && (
                <>
                  {" "}
                  <span className="font-bold text-black">{totalTelechargements}</span> affiche{totalTelechargements > 1 ? "s" : ""}{" "}
                  téléchargée{totalTelechargements > 1 ? "s" : ""} par les liens.
                </>
              )}
            </p>
            <a href="/affiche" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline">
              <ExternalLink size={14} /> Ouvrir la page publique
            </a>
          </div>

          <FormulaireLienFlasher lienCree={p.lienCree === "1"} />

          {liens.length === 0 ? (
            <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
              Aucun lien pour l&apos;instant. La page reste aussi accessible sans lien : <code className="text-[12px]">{urlGenerale}</code>
            </p>
          ) : (
            <ul className="grid gap-3 xl:grid-cols-2">
              {liens.map((l) => (
                <CarteLienFlasher key={l.id} l={l} />
              ))}
            </ul>
          )}
        </section>
      )}

      {vue === "formateurs" && (
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-7">
          <p className="mb-5 max-w-3xl text-sm text-black/55">
            Affiche « FORMATION » pour annoncer un formateur, en paysage (publication) ou en story (modèle FODR-5). Les
            textes sont préremplis d&apos;après la formation et restent modifiables ; rien n&apos;est enregistré.
          </p>
          {affectations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
              Aucun formateur n&apos;est affecté à une formation. Ajoutez des formateurs dans l&apos;onglet{" "}
              <Link href="/admin/formateurs" className="font-bold text-primary hover:underline">
                Formateurs
              </Link>
              , puis cochez-les dans le formulaire d&apos;une{" "}
              <Link href="/admin/formations" className="font-bold text-primary hover:underline">
                formation
              </Link>
              .
            </p>
          ) : (
            <EditeurAfficheFormateur affectations={affectations} partenaires={logos} evenement={evenementAffiche(forum)} />
          )}
        </section>
      )}

      {vue === "panelistes" && (
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-7">
          <p className="mb-5 max-w-3xl text-sm text-black/55">
            Affiche « PANEL » pour annoncer un panéliste du {forum.code}, en paysage (publication) ou en story (modèle
            FODR-5). Les textes sont préremplis et restent modifiables ; rien n&apos;est enregistré.
          </p>
          {panelistes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
              Aucun panéliste pour l&apos;instant. Ajoutez-les dans l&apos;onglet{" "}
              <Link href="/admin/panelistes" className="font-bold text-primary hover:underline">
                Panélistes
              </Link>
              .
            </p>
          ) : (
            <EditeurAfficheFormateur type="paneliste" affectations={panelistes} partenaires={logos} evenement={evenementAffiche(forum)} />
          )}
        </section>
      )}

      {vue === "partenaires" && (
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-7">
          <p className="mb-5 max-w-3xl text-sm text-black/55">
            Affiche « Partenaire » du {forum.code}, en publication ou en story, avec le logo du partenaire choisi. Les
            textes sont préremplis d&apos;après l&apos;édition et restent modifiables ; rien n&apos;est enregistré. Pour un
            bon rendu, le logo doit être net, idéalement en PNG à fond transparent.
          </p>
          {tousPartenaires.length === 0 ? (
            <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
              Aucun partenaire pour l&apos;instant. Ajoutez-les avec leur logo dans l&apos;onglet{" "}
              <Link href="/admin/partenaires" className="font-bold text-primary hover:underline">
                Partenaires
              </Link>
              .
            </p>
          ) : (
            <EditeurAffichePartenaire
              partenaires={tousPartenaires}
              evenement={evenementAffiche(forum)}
              edition={titreEdition(forum.edition, forum.debut)}
              jours={joursEvenement(forum.debut, forum.fin)}
              panels={forum.panels}
            />
          )}
        </section>
      )}

      {vue === "bienvenue" && (
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-7">
          <p className="mb-5 max-w-3xl text-sm text-black/55">
            Affiche « Bienvenue » du {forum.code} : publication ou story comme celle du FODR-4, ou modèles « J&apos;y
            serai ! » FODR-5 Nature et Charte CJP. Les textes sont
            préremplis d&apos;après l&apos;édition et restent modifiables ; rien n&apos;est enregistré.
          </p>
          <EditeurAfficheBienvenue
            evenement={evenementAffiche(forum)}
            edition={titreEdition(forum.edition, forum.debut)}
            jours={joursEvenement(forum.debut, forum.fin)}
            panels={forum.panels}
          />
        </section>
      )}

      {vue === "creer" && (
        <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:p-7">
          <p className="mb-5 max-w-3xl text-sm text-black/55">
            Aperçu identique à la page publique « J&apos;y serai ! », pour vérifier le rendu ou préparer les affiches des
            intervenants. Rien n&apos;est compté ni enregistré.
          </p>
          <EditeurAffiche evenement={evenementAffiche(forum)} partenaires={logos} panels={forum.panels} roleImpose={null} />
        </section>
      )}
    </div>
  );
}
