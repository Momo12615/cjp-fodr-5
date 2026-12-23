"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";

import { notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import {
  ACTIVITES_FORUM,
  MODELES_AFFICHE_PARTENAIRE,
  nomFichierAffichePartenaire,
  TITRES_PARTENAIRE,
  type ModeleAffichePartenaire,
} from "@/lib/affichePartenaire";
import { CONTACTS_AFFICHE } from "@/lib/site";

import { dessinerAffiche } from "../dessinerAffiche";
import {
  chargerRessourcesAffiche,
  type EvenementAffiche,
  type RessourcesAffiche,
} from "../outils";
import { dessinerAffichePartenaire } from "./dessinerAffichePartenaire";
import {
  carreTexte,
  logoEnCarre,
  preparerLogo,
  type LogoAffiche,
} from "./preparerLogo";

export type PartenaireAffiche = {
  id: string;
  nom: string;
  logo: string;
  visible: boolean;
};

/** Charge le logo puis rogne ses bandes unies et repère un fond transparent (voir preparerLogo). */
function chargerLogo(src: string): Promise<LogoAffiche> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(preparerLogo(img));
    img.onerror = () => reject(new Error("logo"));
    img.src = src;
  });
}

/**
 * Affiches « Partenaire » en deux formats (publication, story) : on choisit un partenaire, son
 * logo est repris de l'onglet Partenaires ; titre, dates, lieu et contacts sont préremplis
 * d'après l'édition et restent modifiables. Tout est dessiné dans le navigateur ; rien n'est enregistré.
 */
export function EditeurAffichePartenaire({
  partenaires,
  evenement,
  edition,
  jours: joursInitiaux,
  panels,
}: {
  partenaires: PartenaireAffiche[];
  evenement: EvenementAffiche;
  /** « 5ème ÉDITION 2027 » */
  edition: string;
  /** « 7 Mai », « 8 Mai » */
  jours: string[];
  /** Panels de l'édition, listés sur les modèles « J'y serai ! » */
  panels: readonly string[];
}) {
  const canevas = useRef<HTMLCanvasElement>(null);
  const [ressources, setRessources] = useState<RessourcesAffiche | null>(null);
  const [modele, setModele] = useState<ModeleAffichePartenaire>("publication");
  const [id, setId] = useState(partenaires[0]?.id ?? "");
  const choix = partenaires.find((p) => p.id === id) ?? partenaires[0];
  const [titre, setTitre] = useState<string>(TITRES_PARTENAIRE[0]);
  const [jours, setJours] = useState(joursInitiaux.join(", "));
  const [lieu, setLieu] = useState(evenement.lieu);
  const [email, setEmail] = useState(CONTACTS_AFFICHE.email);
  const [telephone, setTelephone] = useState(CONTACTS_AFFICHE.telephone);
  const [logo, setLogo] = useState<{
    src: string;
    image: LogoAffiche | null;
  } | null>(null);

  useEffect(() => {
    let actif = true;
    // Police, logos du CJP et de l'université (le logo du partenaire est chargé à part).
    chargerRessourcesAffiche([])
      .then((r) => actif && setRessources(r))
      .catch(() =>
        notifier.erreur(
          "Affiche indisponible",
          "Les logos n'ont pas pu être chargés. Rechargez la page.",
        ),
      );
    return () => {
      actif = false;
    };
  }, []);

  useEffect(() => {
    let actif = true;
    const src = choix?.logo;
    if (!src) return;
    chargerLogo(src)
      .then((image) => actif && setLogo({ src, image }))
      .catch(() => actif && setLogo({ src, image: null }));
    return () => {
      actif = false;
    };
  }, [choix?.logo]);

  const imageLogo = choix && logo?.src === choix.logo ? logo.image : null;
  const logoEnCours = Boolean(choix) && logo?.src !== choix?.logo;
  const logoIntrouvable =
    Boolean(choix) && logo?.src === choix?.logo && !logo?.image;
  const format = MODELES_AFFICHE_PARTENAIRE[modele];
  /** Modèles « J'y serai ! » : le logo y prend la place de la photo. */
  const jySerai = modele === "fodr5" || modele === "cjp";

  // Logo posé sur un carré blanc, pour la zone photo (ronde pour FODR-5 Nature : logo plus petit)
  const carre = useMemo(() => {
    if (!jySerai || !ressources || !choix || logoEnCours) return null;
    return imageLogo
      ? logoEnCarre(imageLogo, modele === "fodr5" ? 0.62 : 0.74)
      : carreTexte(choix.nom, ressources.police);
  }, [jySerai, ressources, choix, logoEnCours, imageLogo, modele]);

  useEffect(() => {
    const c = canevas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !ressources || !choix) return;
    const listeJours = jours
      .split(",")
      .map((j) => j.trim())
      .filter(Boolean)
      .slice(0, 4);
    ctx.clearRect(0, 0, c.width, c.height);
    if (modele === "fodr5" || modele === "cjp") {
      // Bandeau = titre, nom du partenaire, activités sur la ligne « profession », pas de pastille
      // de rôle ; panels de l'édition et contacts sous le nom
      dessinerAffiche(
        ctx,
        ressources,
        { ...evenement, lieu },
        {
          nom: choix.nom,
          profession: ACTIVITES_FORUM.join(" · "),
          role: "",
          bandeau: (titre.trim() || "Partenaire").toUpperCase(),
          photo: carre ? { ...carre, zoom: 1, dx: 0, dy: 0 } : null,
          panels,
          contacts: { email, telephone },
        },
        modele,
      );
      return;
    }
    dessinerAffichePartenaire(
      ctx,
      ressources,
      { ...evenement, lieu },
      {
        titre,
        nom: choix.nom,
        logo: imageLogo,
        edition,
        jours: listeJours.length ? listeJours : joursInitiaux,
        lieu,
        activites: ACTIVITES_FORUM,
        email,
        telephone,
      },
      modele,
    );
  }, [
    ressources,
    choix,
    evenement,
    edition,
    modele,
    titre,
    jours,
    lieu,
    email,
    telephone,
    imageLogo,
    joursInitiaux,
    format,
    carre,
    panels,
  ]);

  function telecharger() {
    canevas.current?.toBlob((blob) => {
      if (!blob)
        return notifier.erreur("Téléchargement impossible", "Réessayez.");
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = nomFichierAffichePartenaire(choix?.nom ?? "", modele);
      lien.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  }

  if (partenaires.length === 0) return null;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="flex flex-col gap-4">
        <div
          className="grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label="Format de l'affiche"
        >
          {(
            Object.keys(MODELES_AFFICHE_PARTENAIRE) as ModeleAffichePartenaire[]
          ).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={modele === m}
              onClick={() => setModele(m)}
              className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                modele === m
                  ? "border-primary bg-primary/5"
                  : "border-black/10 hover:border-black/20"
              }`}
            >
              <span className="block text-[13px] font-extrabold text-black">
                {MODELES_AFFICHE_PARTENAIRE[m].nom}
              </span>
              <span className="block text-[11px] text-black/45">
                {MODELES_AFFICHE_PARTENAIRE[m].detail}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ap-partenaire" className={styles.libelle}>
            Partenaire
          </label>
          <select
            id="ap-partenaire"
            value={choix?.id}
            onChange={(e) => setId(e.target.value)}
            className={styles.champ}
          >
            {partenaires.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
                {p.visible ? "" : " (masqué sur l'accueil)"}
              </option>
            ))}
          </select>
          {logoIntrouvable && (
            <p className="text-[12px] text-orange-700">
              Le logo n&apos;a pas pu être chargé : le nom du partenaire est
              affiché à la place.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ap-titre" className={styles.libelle}>
            Titre au-dessus du logo
          </label>
          <input
            id="ap-titre"
            list="ap-titres"
            value={titre}
            maxLength={40}
            onChange={(e) => setTitre(e.target.value)}
            className={styles.champ}
          />
          <datalist id="ap-titres">
            {TITRES_PARTENAIRE.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div
          className={
            jySerai ? "flex flex-col gap-1.5" : "grid grid-cols-2 gap-3"
          }
        >
          {!jySerai && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ap-jours" className={styles.libelle}>
                Jours{" "}
                <span className="font-normal normal-case text-black/40">
                  (séparés par des virgules)
                </span>
              </label>
              <input
                id="ap-jours"
                value={jours}
                maxLength={60}
                onChange={(e) => setJours(e.target.value)}
                className={styles.champ}
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ap-lieu" className={styles.libelle}>
              Lieu
            </label>
            <input
              id="ap-lieu"
              value={lieu}
              maxLength={60}
              onChange={(e) => setLieu(e.target.value)}
              className={styles.champ}
            />
          </div>
        </div>

        {jySerai && (
          <p className="rounded-xl bg-black/[0.03] px-3 py-2 text-[12px] text-black/55">
            Modèle « J&apos;y serai ! » : le logo prend la place de la photo, le
            titre s&apos;affiche dans le bandeau, puis les activités, les panels
            de l&apos;édition et les contacts sous le nom. Dates et site comme
            sur les autres affiches de l&apos;édition.
          </p>
        )}
        <fieldset className="flex flex-col gap-3 rounded-xl border border-black/5 bg-black/[0.02] p-3">
          <legend className="px-1 text-[12px] font-bold text-black/60">
            Contacts (facultatifs)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <input
              aria-label="E-mail de contact"
              type="email"
              value={email}
              maxLength={60}
              placeholder="E-mail"
              onChange={(e) => setEmail(e.target.value)}
              className={styles.champ}
            />
            <input
              aria-label="Téléphone de contact"
              type="tel"
              value={telephone}
              maxLength={30}
              placeholder="+224 …"
              onChange={(e) => setTelephone(e.target.value)}
              className={styles.champ}
            />
          </div>
          <p className="text-[11px] text-black/45">
            Préremplis avec les contacts du forum.{" "}
            {jySerai
              ? "Champs vidés : la ligne des contacts disparaît."
              : "Champs vidés : l'adresse du site est imprimée à la place."}
          </p>
        </fieldset>

        <p className="text-[12px] text-black/45">
          Activités imprimées : {ACTIVITES_FORUM.join(" · ")}. Édition, thème et
          nom du forum viennent de la configuration de l&apos;édition.
        </p>

        <button
          type="button"
          onClick={telecharger}
          disabled={!ressources || logoEnCours}
          className={styles.boutonPrincipal}
        >
          <Download size={15} /> Télécharger l&apos;affiche (PNG)
        </button>
      </div>

      <div className="flex items-start justify-center xl:sticky xl:top-24">
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-black/10 bg-black/[0.03] ${modele !== "publication" ? "max-w-[min(26rem,calc((100vh-8rem)*0.5625))]" : ""}`}
        >
          {(!ressources || logoEnCours) && (
            <span className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-white/60 text-sm font-semibold text-black/50">
              <LoaderCircle size={18} className="animate-spin" /> Préparation de
              l&apos;affiche…
            </span>
          )}
          <canvas
            key={modele}
            ref={canevas}
            width={format.largeur}
            height={format.hauteur}
            className="block h-auto w-full"
            aria-label={`Aperçu de l'affiche partenaire de ${choix?.nom ?? ""}`}
          />
        </div>
      </div>
    </div>
  );
}
