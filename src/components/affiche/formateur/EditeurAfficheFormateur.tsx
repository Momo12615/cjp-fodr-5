"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";

import { notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import {
  MODELES_AFFICHE_FORMATEUR,
  nomFichierAfficheFormateur,
  RECADRAGE_FORMATEUR,
  TYPES_AFFICHE,
  type ModeleAfficheFormateur,
  type TypeAffiche,
} from "@/lib/afficheFormateur";

import { dessinerAffiche } from "../dessinerAffiche";
import { chargerRessourcesAffiche, type EvenementAffiche, type ImageAffiche, type RessourcesAffiche } from "../outils";
import { dessinerAfficheFormateur } from "./dessinerAfficheFormateur";

export type AffectationAffiche = {
  /** formationId:formateurId, ou identifiant du panéliste */
  cle: string;
  /** Intitulé de la formation ou du panel */
  formation: string;
  /** « Vendredi 7 – samedi 8 » */
  jours: string;
  /** « mai 2027 » */
  mois: string;
  lieu: string;
  nom: string;
  fonction: string;
  photo: string | null;
  /** Rôle présélectionné dans la pastille ; absent : le rôle choisi est gardé */
  role?: string;
};

type Partenaire = { nom: string; logo: string; largeur: number; hauteur: number };

function chargerPhoto(src: string): Promise<ImageAffiche> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve({ image: img, largeur: img.naturalWidth, hauteur: img.naturalHeight });
    img.onerror = () => reject(new Error("photo"));
    img.src = src;
  });
}

/** Textes de l'affiche, préremplis d'après l'affectation choisie (modifiables). */
function textesDe(a: AffectationAffiche | undefined) {
  return {
    nom: a?.nom ?? "",
    fonction: a?.fonction ?? "",
    theme: a?.formation ?? "",
    jours: a?.jours ?? "",
    mois: a?.mois ?? "",
    lieu: a?.lieu ?? "",
  };
}
type Textes = ReturnType<typeof textesDe>;

const RECADRAGE_INITIAL = -0.35;

/**
 * Affiches « FORMATION » des formateurs, en deux modèles (paysage CJP, story FODR-5) : on choisit
 * un formateur affecté à une formation, les textes sont préremplis (modifiables), la photo se
 * recadre, puis on télécharge le PNG. Tout est dessiné dans le navigateur ; rien n'est enregistré.
 * `type="paneliste"` : les mêmes modèles pour les panélistes, bandeau « PANEL ».
 */
export function EditeurAfficheFormateur({
  type = "formateur",
  affectations,
  partenaires,
  evenement,
}: {
  type?: TypeAffiche;
  affectations: AffectationAffiche[];
  partenaires: Partenaire[];
  /** Forum (édition, code, nom, thème, site) ; dates et lieu viennent de la formation. */
  evenement: EvenementAffiche;
}) {
  const canevas = useRef<HTMLCanvasElement>(null);
  const [ressources, setRessources] = useState<RessourcesAffiche | null>(null);
  const [modele, setModele] = useState<ModeleAfficheFormateur>("paysage");
  const libelles = TYPES_AFFICHE[type];
  const [role, setRole] = useState<string>(affectations[0]?.role ?? libelles.roles[0]);
  const [cle, setCle] = useState(affectations[0]?.cle ?? "");
  const choix = affectations.find((a) => a.cle === cle) ?? affectations[0];

  const [textes, setTextes] = useState(() => ({ cle, ...textesDe(choix) }));
  const t = textes.cle === cle ? textes : { cle, ...textesDe(choix) };
  const changer = (champ: keyof Textes, valeur: string) => setTextes({ ...t, [champ]: valeur });

  const [zoom, setZoom] = useState(1);
  const [hauteurPhoto, setHauteurPhoto] = useState(RECADRAGE_INITIAL);
  const [photo, setPhoto] = useState<{ src: string; image: ImageAffiche | null } | null>(null);

  useEffect(() => {
    let actif = true;
    chargerRessourcesAffiche(partenaires)
      .then((r) => actif && setRessources(r))
      .catch(() => notifier.erreur("Affiche indisponible", "Les logos n'ont pas pu être chargés. Rechargez la page."));
    return () => {
      actif = false;
    };
  }, [partenaires]);

  useEffect(() => {
    let actif = true;
    const src = choix?.photo;
    if (!src) return;
    chargerPhoto(src)
      .then((image) => actif && setPhoto({ src, image }))
      .catch(() => actif && setPhoto({ src, image: null }));
    return () => {
      actif = false;
    };
  }, [choix?.photo]);

  const imagePhoto = choix?.photo && photo?.src === choix.photo ? photo.image : null;
  const photoEnCours = Boolean(choix?.photo) && photo?.src !== choix?.photo;
  const format = MODELES_AFFICHE_FORMATEUR[modele];

  useEffect(() => {
    const c = canevas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !ressources || !choix) return;
    const e: EvenementAffiche = { ...evenement, jours: t.jours, mois: t.mois, lieu: t.lieu };
    ctx.clearRect(0, 0, c.width, c.height);
    if (modele === "paysage") {
      dessinerAfficheFormateur(ctx, ressources, e, { type, theme: t.theme, nom: t.nom, fonction: t.fonction, photo: imagePhoto, zoom, hauteurPhoto });
    } else {
      // Modèle « J'y serai ! » FODR-5, bandeau « FORMATION » et thème de la formation sous le rôle.
      // dy très grand : placerPhoto le ramène à la limite (haut ou bas de la photo contre le cercle).
      dessinerAffiche(
        ctx,
        ressources,
        e,
        {
          nom: t.nom,
          profession: t.fonction,
          role,
          panel: t.theme,
          libellePanel: libelles.libellePanel,
          bandeau: libelles.titre,
          photo: imagePhoto ? { ...imagePhoto, zoom, dx: 0, dy: -hauteurPhoto * 10_000 } : null,
        },
        "fodr5",
      );
    }
  }, [ressources, choix, evenement, modele, type, libelles, role, t.theme, t.nom, t.fonction, t.jours, t.mois, t.lieu, imagePhoto, zoom, hauteurPhoto, format]);

  function telecharger() {
    canevas.current?.toBlob((blob) => {
      if (!blob) return notifier.erreur("Téléchargement impossible", "Réessayez.");
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = nomFichierAfficheFormateur(t.nom, modele, type);
      lien.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  }

  if (affectations.length === 0) return null;

  const champ = (nom: keyof Textes, libelle: string, max = 120) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`af-${nom}`} className={styles.libelle}>
        {libelle}
      </label>
      <input id={`af-${nom}`} value={t[nom]} maxLength={max} onChange={(e) => changer(nom, e.target.value)} className={styles.champ} />
    </div>
  );

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Modèle d'affiche">
          {(Object.keys(MODELES_AFFICHE_FORMATEUR) as ModeleAfficheFormateur[]).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={modele === m}
              onClick={() => setModele(m)}
              className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                modele === m ? "border-primary bg-primary/5" : "border-black/10 hover:border-black/20"
              }`}
            >
              <span className="block text-[13px] font-extrabold text-black">{MODELES_AFFICHE_FORMATEUR[m].nom}</span>
              <span className="block text-[11px] text-black/45">{MODELES_AFFICHE_FORMATEUR[m].detail}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="af-choix" className={styles.libelle}>
            {libelles.libelleChoix}
          </label>
          <select
            id="af-choix"
            value={cle}
            onChange={(e) => {
              setCle(e.target.value);
              const suivant = affectations.find((a) => a.cle === e.target.value);
              if (suivant?.role) setRole(suivant.role);
              setZoom(1);
              setHauteurPhoto(RECADRAGE_INITIAL);
            }}
            className={styles.champ}
          >
            {affectations.map((a) => (
              <option key={a.cle} value={a.cle}>
                {a.nom} — {a.formation}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {champ("nom", "Nom imprimé", 60)}
          {champ("fonction", "Fonction", 80)}
        </div>
        {modele === "story" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="af-role" className={styles.libelle}>
              Pastille
            </label>
            <select id="af-role" value={role} onChange={(e) => setRole(e.target.value)} className={styles.champ}>
              {libelles.roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="af-theme" className={styles.libelle}>
            {libelles.libelleChampTheme}
          </label>
          <textarea
            id="af-theme"
            value={t.theme}
            maxLength={200}
            rows={2}
            onChange={(e) => changer("theme", e.target.value)}
            className={`${styles.champ} resize-none`}
          />
        </div>
        <div className="grid grid-cols-[1.3fr_1fr] gap-3">
          {champ("jours", "Jours", 50)}
          {champ("mois", "Mois", 30)}
        </div>
        {champ("lieu", "Lieu", 60)}

        {choix?.photo ? (
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-black/5 bg-black/[0.02] p-3">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-black/60">
              Zoom de la photo
              <input
                type="range"
                min={RECADRAGE_FORMATEUR.zoomMin}
                max={RECADRAGE_FORMATEUR.zoomMax}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="accent-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-black/60">
              Cadrage (haut ↔ bas)
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={hauteurPhoto}
                onChange={(e) => setHauteurPhoto(Number(e.target.value))}
                className="accent-primary"
              />
            </label>
          </div>
        ) : (
          <p className="rounded-xl bg-orange-50 px-3 py-2 text-[12px] text-orange-700">
            {libelles.sansPhoto}
            {modele === "paysage" ? " : ses initiales sont affichées" : " : une silhouette est affichée"}. Ajoutez-la dans
            l&apos;onglet {libelles.onglet}.
          </p>
        )}

        <button type="button" onClick={telecharger} disabled={!ressources || photoEnCours} className={styles.boutonPrincipal}>
          <Download size={15} /> Télécharger l&apos;affiche (PNG)
        </button>
      </div>

      <div className="flex items-start justify-center xl:sticky xl:top-24">
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-black/10 bg-black/[0.03] ${modele === "story" ? "max-w-[min(26rem,calc((100vh-8rem)*0.5625))]" : ""}`}
        >
          {(!ressources || photoEnCours) && (
            <span className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-white/60 text-sm font-semibold text-black/50">
              <LoaderCircle size={18} className="animate-spin" /> Préparation de l&apos;affiche…
            </span>
          )}
          <canvas
            key={modele}
            ref={canevas}
            width={format.largeur}
            height={format.hauteur}
            className="block h-auto w-full"
            aria-label={`Aperçu de l'affiche de ${t.nom}`}
          />
        </div>
      </div>
    </div>
  );
}
