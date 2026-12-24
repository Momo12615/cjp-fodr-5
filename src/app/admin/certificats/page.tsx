import type { Metadata } from "next";
import { connection } from "next/server";
import { Award, CheckCircle2, Download, Eye, ExternalLink, LayoutTemplate, ShieldCheck } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { LIMITES } from "@/lib/apercu";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { MODELE_PAR_DEFAUT, MODELES, type IdModele } from "@/lib/pdf/modeles";
import { lireReglagesDirect } from "@/lib/reglages";
import { filtreEligible, formationEnCours } from "@/lib/regles-delivrance";
import { editionEnCoursDirecte } from "@/lib/editions";

import { BoutonDelivrer, BoutonModele, InterrupteurTelechargements } from "./Commandes";

export const metadata: Metadata = { title: "Certificats" };
export const instant = false;

const nombre = new Intl.NumberFormat("fr-FR");

export default async function PageCertificats() {
  await exigerAdmin();
  await connection();
  const maintenant = new Date();
  const [reglages, delivres, compteurs, derniere, aDelivrer, dejaDelivres, forum] = await Promise.all([
    lireReglagesDirect(),
    prisma.certificat.count({ where: { revoque: false } }),
    prisma.certificat.aggregate({ _sum: { telechargements: true, verifications: true } }),
    prisma.formation.findFirst({ orderBy: { dateDebut: "desc" }, select: { titre: true } }),
    prisma.formation.findMany({
      where: { inscriptions: { some: filtreEligible } },
      orderBy: { dateDebut: "desc" },
      select: {
        id: true,
        titre: true,
        dateDebut: true,
        dateFin: true,
        evenement: true,
        _count: { select: { inscriptions: { where: filtreEligible } } },
      },
    }),
    prisma.inscription.groupBy({ by: ["formationId"], where: { certificat: { isNot: null } }, _count: { _all: true } }),
    editionEnCoursDirecte(),
  ]);
  const delivresPar = new Map(dejaDelivres.map((g) => [g.formationId, g._count._all]));

  // Valeurs de l'aperçu : l'édition en cours, avec un nom d'exemple.
  const exemple = {
    modele: reglages.modeleCertificat,
    nom: "Prénom Nom",
    formation: derniere?.titre ?? "Intitulé de la formation",
    evenement: forum.code,
    debut: forum.debut,
    fin: forum.fin,
  };
  const srcApercu = `/admin/certificats/apercu?${new URLSearchParams(exemple)}`;
  const ids = Object.keys(MODELES) as IdModele[];

  const chiffres = [
    { libelle: "Certificats délivrés", valeur: delivres, Icone: Award },
    { libelle: "Téléchargements", valeur: compteurs._sum.telechargements ?? 0, Icone: Download },
    { libelle: "Vérifications (QR)", valeur: compteurs._sum.verifications ?? 0, Icone: ShieldCheck },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {chiffres.map(({ libelle, valeur, Icone }) => (
          <div key={libelle} className={`${styles.carte} flex items-center gap-4`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-primary">
              <Icone size={19} />
            </span>
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-black">{nombre.format(valeur)}</p>
              <p className="text-[11px] font-semibold text-black/45">{libelle}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Délivrance */}
      <section className={styles.carte}>
        <div className="flex items-center gap-2">
          <Award size={17} className="text-primary" />
          <h2 className={styles.titreCarte}>Délivrer les certificats</h2>
        </div>
        <p className={styles.sousTitreCarte}>
          Inscriptions « Validée » ou « Présent » sans certificat. Le nom actuel du candidat est imprimé ; il devient
          aussitôt trouvable sur l&apos;accueil.
        </p>
        {aDelivrer.length === 0 ? (
          <p className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
            <CheckCircle2 size={16} /> Toutes les inscriptions validées ont leur certificat.
          </p>
        ) : (
          <ul className="mt-5 flex flex-col divide-y divide-black/5 rounded-2xl border border-black/5">
            {aDelivrer.map((f) => {
              const enCours = formationEnCours(f.dateFin, maintenant);
              const deja = delivresPar.get(f.id) ?? 0;
              return (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
                  <div className="min-w-0">
                    <p className="font-bold text-black">{f.titre}</p>
                    <p className="text-[12px] text-black/45">
                      {formaterPeriode(f.dateDebut, f.dateFin)}
                      {f.evenement && ` · ${f.evenement}`} · {nombre.format(f._count.inscriptions)} à délivrer
                      {deja > 0 && ` · ${nombre.format(deja)} déjà délivré${deja > 1 ? "s" : ""}`}
                    </p>
                    {enCours && (
                      <p className={`${styles.pastille} ${styles.pastilleOrange} mt-1.5`}>Formation pas encore terminée</p>
                    )}
                  </div>
                  <BoutonDelivrer formationId={f.id} nombre={f._count.inscriptions} titre={f.titre} enCours={enCours} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Téléchargement sur l'accueil */}
      <section className={styles.carte}>
        <h2 className={styles.titreCarte}>Téléchargement sur l&apos;accueil</h2>
        <p className={styles.sousTitreCarte}>S&apos;applique à la recherche de l&apos;accueil et à la page de vérification</p>
        <div className="mt-5">
          <InterrupteurTelechargements ouverts={reglages.telechargementsOuverts} />
        </div>
      </section>

      {/* Modèle */}
      <section className={styles.carte}>
        <div className="flex items-center gap-2">
          <LayoutTemplate size={17} className="text-primary" />
          <h2 className={styles.titreCarte}>Modèle de certificat</h2>
        </div>
        <p className={styles.sousTitreCarte}>Le modèle choisi sert à tous les certificats téléchargés</p>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {ids.map((id) => {
            const actif = id === reglages.modeleCertificat;
            return (
              <li
                key={id}
                className={`overflow-hidden rounded-2xl border-2 bg-white transition-colors ${
                  actif ? "border-primary shadow-[0_0_0_4px_rgba(255,152,0,0.12)]" : "border-black/5"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- image privée, servie par une route admin */}
                <img
                  src={`/admin/certificats/miniature/${id}`}
                  alt={`Modèle « ${MODELES[id].nom} »`}
                  width={960}
                  height={679}
                  className="aspect-[960/679] w-full border-b border-black/5 bg-black/[0.02] object-cover"
                />
                <div className="flex flex-col gap-3 p-4">
                  <div>
                    <p className="font-extrabold text-black">{MODELES[id].nom}</p>
                    <p className="mt-0.5 text-[12px] text-black/50">{MODELES[id].description}</p>
                    {MODELES[id].edition && (
                      <p className="mt-2 rounded-lg bg-orange-50 px-2.5 py-1.5 text-[11px] font-semibold text-orange-700">
                        Réservé au {MODELES[id].edition} : les certificats des autres éditions gardent le modèle «{" "}
                        {MODELES[MODELE_PAR_DEFAUT].nom} ».
                      </p>
                    )}
                  </div>
                  <BoutonModele id={id} actif={actif} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Aperçu */}
      <section className={styles.carte}>
        <div className="flex items-center gap-2">
          <Eye size={17} className="text-primary" />
          <h2 className={styles.titreCarte}>Aperçu</h2>
        </div>
        <p className={styles.sousTitreCarte}>
          Essayez un nom ou un intitulé long pour vérifier la mise en page. L&apos;aperçu porte la mention « APERÇU ».
        </p>

        <form action="/admin/certificats/apercu" method="get" target="apercu-certificat" className="mt-5 grid gap-4 md:grid-cols-6">
          {ids.length > 1 ? (
            <div className="flex flex-col gap-2 md:col-span-6">
              <label htmlFor="apercu-modele" className={styles.libelle}>
                Modèle
              </label>
              <select id="apercu-modele" name="modele" defaultValue={exemple.modele} className={styles.champ}>
                {ids.map((id) => (
                  <option key={id} value={id}>
                    {MODELES[id].nom}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input type="hidden" name="modele" value={exemple.modele} />
          )}
          <div className="flex flex-col gap-2 md:col-span-3">
            <label htmlFor="apercu-nom" className={styles.libelle}>
              Nom imprimé
            </label>
            <input id="apercu-nom" name="nom" defaultValue={exemple.nom} required maxLength={LIMITES.nom} className={styles.champ} />
          </div>
          <div className="flex flex-col gap-2 md:col-span-3">
            <label htmlFor="apercu-formation" className={styles.libelle}>
              Formation
            </label>
            <input
              id="apercu-formation"
              name="formation"
              defaultValue={exemple.formation}
              required
              maxLength={LIMITES.formation}
              className={styles.champ}
            />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="apercu-evenement" className={styles.libelle}>
              Événement
            </label>
            <input
              id="apercu-evenement"
              name="evenement"
              defaultValue={exemple.evenement}
              maxLength={LIMITES.evenement}
              className={styles.champ}
            />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="apercu-debut" className={styles.libelle}>
              Début
            </label>
            <input id="apercu-debut" name="debut" type="date" defaultValue={exemple.debut} required className={styles.champ} />
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <label htmlFor="apercu-fin" className={styles.libelle}>
              Fin
            </label>
            <input id="apercu-fin" name="fin" type="date" defaultValue={exemple.fin} required className={styles.champ} />
          </div>
          <div className="flex flex-wrap justify-end gap-3 md:col-span-6">
            <button type="submit" formTarget="_blank" className={styles.boutonSecondaire}>
              <ExternalLink size={15} /> Nouvel onglet
            </button>
            <button type="submit" className={styles.boutonPrincipal}>
              <Eye size={15} /> Mettre à jour l&apos;aperçu
            </button>
          </div>
        </form>

        <div className="mt-5 overflow-hidden rounded-2xl border border-black/10 bg-black/[0.03]">
          <iframe
            name="apercu-certificat"
            title="Aperçu du certificat"
            src={srcApercu}
            className="aspect-[842/620] min-h-[360px] w-full"
          />
        </div>
      </section>
    </div>
  );
}
