"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";

import { notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import {
  ACTIVITES_FORUM,
  MODELES_AFFICHE_BIENVENUE,
  nomFichierAfficheBienvenue,
  type ModeleAfficheBienvenue,
} from "@/lib/affichePartenaire";
import { CONTACTS_AFFICHE } from "@/lib/site";

import { dessinerAffiche } from "../dessinerAffiche";
import { chargerRessourcesAffiche, type EvenementAffiche, type RessourcesAffiche } from "../outils";
import { dessinerAffichePartenaire } from "../partenaire/dessinerAffichePartenaire";
import { logoEnCarre } from "../partenaire/preparerLogo";

/** Ligne imprimée sous le bandeau des modèles « J'y serai ! » (modifiable). */
const ACCUEIL_DEFAUT = "À tous les participants";

/**
 * Affiche « Bienvenue » (d'après celle du FODR-4) : en publication ou en story, même décor que
 * l'affiche partenaire claire avec le mot d'accueil en grand à la place du logo ; sur les modèles
 * « J'y serai ! » (FODR-5 Nature, Charte CJP), logo du CJP dans la zone photo, mot d'accueil dans le
 * bandeau, ligne d'accueil, activités, panels et contacts dessous. Textes
 * préremplis d'après l'édition et modifiables ; tout est dessiné dans le navigateur.
 */
export function EditeurAfficheBienvenue({
  evenement,
  edition,
  jours: joursInitiaux,
  panels,
}: {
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
  const [modele, setModele] = useState<ModeleAfficheBienvenue>("publication");
  const [mot, setMot] = useState("Bienvenue");
  const [accueil, setAccueil] = useState(ACCUEIL_DEFAUT);
  const [jours, setJours] = useState(joursInitiaux.join(", "));
  const [lieu, setLieu] = useState(evenement.lieu);
  const [email, setEmail] = useState(CONTACTS_AFFICHE.email);
  const [telephone, setTelephone] = useState(CONTACTS_AFFICHE.telephone);
  const format = MODELES_AFFICHE_BIENVENUE[modele];
  const jySerai = modele === "fodr5" || modele === "cjp";

  // Logo du CJP sur un carré blanc, pour la zone photo (plus petit dans le cercle de FODR-5 Nature)
  const carre = useMemo(
    () => (jySerai && ressources ? logoEnCarre(ressources.logoCjp, modele === "fodr5" ? 0.62 : 0.74) : null),
    [jySerai, ressources, modele],
  );

  useEffect(() => {
    let actif = true;
    chargerRessourcesAffiche([])
      .then((r) => actif && setRessources(r))
      .catch(() => notifier.erreur("Affiche indisponible", "Les logos n'ont pas pu être chargés. Rechargez la page."));
    return () => {
      actif = false;
    };
  }, []);

  useEffect(() => {
    const c = canevas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !ressources) return;
    const listeJours = jours
      .split(",")
      .map((j) => j.trim())
      .filter(Boolean)
      .slice(0, 4);
    ctx.clearRect(0, 0, c.width, c.height);
    if (modele === "fodr5" || modele === "cjp") {
      dessinerAffiche(
        ctx,
        ressources,
        { ...evenement, lieu },
        {
          nom: accueil.trim(),
          profession: ACTIVITES_FORUM.join(" · "),
          role: "",
          bandeau: (mot.trim() || "Bienvenue").toUpperCase(),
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
        titre: "",
        nom: "",
        logo: null,
        mot,
        edition,
        jours: listeJours.length ? listeJours : joursInitiaux,
        lieu,
        activites: ACTIVITES_FORUM,
        email,
        telephone,
      },
      modele,
    );
  }, [ressources, evenement, edition, modele, mot, accueil, jours, lieu, email, telephone, joursInitiaux, format, carre, panels]);

  function telecharger() {
    canevas.current?.toBlob((blob) => {
      if (!blob) return notifier.erreur("Téléchargement impossible", "Réessayez.");
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = nomFichierAfficheBienvenue(evenement.code, modele);
      lien.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Format de l'affiche">
          {(Object.keys(MODELES_AFFICHE_BIENVENUE) as ModeleAfficheBienvenue[]).map((m) => (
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
              <span className="block text-[13px] font-extrabold text-black">{MODELES_AFFICHE_BIENVENUE[m].nom}</span>
              <span className="block text-[11px] text-black/45">{MODELES_AFFICHE_BIENVENUE[m].detail}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ab-mot" className={styles.libelle}>
            Mot d&apos;accueil
          </label>
          <input id="ab-mot" value={mot} maxLength={24} onChange={(e) => setMot(e.target.value)} className={styles.champ} />
        </div>

        {jySerai && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ab-accueil" className={styles.libelle}>
              Ligne sous le bandeau
            </label>
            <input
              id="ab-accueil"
              value={accueil}
              maxLength={40}
              onChange={(e) => setAccueil(e.target.value)}
              className={styles.champ}
            />
          </div>
        )}

        <div className={jySerai ? "flex flex-col gap-1.5" : "grid grid-cols-2 gap-3"}>
          {!jySerai && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ab-jours" className={styles.libelle}>
                Jours <span className="font-normal normal-case text-black/40">(séparés par des virgules)</span>
              </label>
              <input id="ab-jours" value={jours} maxLength={60} onChange={(e) => setJours(e.target.value)} className={styles.champ} />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ab-lieu" className={styles.libelle}>
              Lieu
            </label>
            <input id="ab-lieu" value={lieu} maxLength={60} onChange={(e) => setLieu(e.target.value)} className={styles.champ} />
          </div>
        </div>

        <fieldset className="flex flex-col gap-3 rounded-xl border border-black/5 bg-black/[0.02] p-3">
          <legend className="px-1 text-[12px] font-bold text-black/60">Contacts (facultatifs)</legend>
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

        {jySerai && (
          <p className="rounded-xl bg-black/[0.03] px-3 py-2 text-[12px] text-black/55">
            Modèle « J&apos;y serai ! » : le logo du CJP prend la place de la photo, le mot d&apos;accueil s&apos;affiche
            dans le bandeau, puis la ligne d&apos;accueil, les activités, les panels et les contacts. Dates et site comme
            sur les autres affiches de l&apos;édition.
          </p>
        )}

        <p className="text-[12px] text-black/45">
          Activités imprimées : {ACTIVITES_FORUM.join(" · ")}. Édition, thème et nom du forum viennent de la
          configuration de l&apos;édition.
        </p>

        <button type="button" onClick={telecharger} disabled={!ressources} className={styles.boutonPrincipal}>
          <Download size={15} /> Télécharger l&apos;affiche (PNG)
        </button>
      </div>

      <div className="flex items-start justify-center xl:sticky xl:top-24">
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-black/10 bg-black/[0.03] ${modele !== "publication" ? "max-w-[min(26rem,calc((100vh-8rem)*0.5625))]" : ""}`}
        >
          {!ressources && (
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
            aria-label="Aperçu de l'affiche de bienvenue"
          />
        </div>
      </div>
    </div>
  );
}
