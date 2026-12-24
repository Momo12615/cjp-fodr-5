"use client";

import type { InputHTMLAttributes } from "react";

import { styles } from "@/components/ui/styles";
import { LICENCES, SEXES } from "@/lib/candidats";
import { DEPARTEMENTS } from "@/lib/site";

export type ChoixFormation = {
  id: string;
  titre: string;
  periode: string;
  evenement: string | null;
  /** null : pas de limite */
  placesRestantes: number | null;
};

type Valeurs = Record<string, string>;
type Erreurs = Partial<Record<string, string>>;

function Erreur({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={`${id}-erreur`} className={styles.erreurChamp}>
      {message}
    </p>
  ) : null;
}

function Champ({
  nom,
  libelle,
  valeurs,
  erreurs,
  ...props
}: { nom: string; libelle: string; valeurs: Valeurs; erreurs: Erreurs } & InputHTMLAttributes<HTMLInputElement>) {
  const erreur = erreurs[nom];
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={nom} className={styles.libelle}>
        {libelle}
      </label>
      <input
        id={nom}
        name={nom}
        defaultValue={valeurs[nom] ?? ""}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${nom}-erreur` : undefined}
        className={styles.champ}
        {...props}
      />
      <Erreur id={nom} message={erreur} />
    </div>
  );
}

/** Boutons radio en pastilles (sexe, licence). */
function Pastilles({
  nom,
  libelle,
  options,
  valeurs,
  erreurs,
}: {
  nom: string;
  libelle: string;
  options: { valeur: string; texte: string }[];
  valeurs: Valeurs;
  erreurs: Erreurs;
}) {
  const erreur = erreurs[nom];
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={erreur ? `${nom}-erreur` : undefined}>
      <legend className={`${styles.libelle} mb-2`}>{libelle}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.valeur} className="cursor-pointer">
            <input
              type="radio"
              name={nom}
              value={o.valeur}
              defaultChecked={valeurs[nom] === o.valeur}
              className="peer sr-only"
              required
            />
            <span className="inline-flex min-w-[64px] items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-semibold text-black/70 transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-black peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20 hover:border-primary/50">
              {o.texte}
            </span>
          </label>
        ))}
      </div>
      <Erreur id={nom} message={erreur} />
    </fieldset>
  );
}

/**
 * Champs d'un candidat : nom, prénom, sexe, téléphone (unique), e-mail (facultatif),
 * licence, département, et la formation à suivre si `formations` est fourni.
 */
export function ChampsCandidat({
  valeurs,
  erreurs,
  formations,
  formationImposee,
}: {
  valeurs: Valeurs;
  erreurs: Erreurs;
  /** Absent : fiche sans choix de formation (modification) */
  formations?: ChoixFormation[];
  /** Lien réservé à une formation : elle est fixée */
  formationImposee?: ChoixFormation;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Champ nom="nom" libelle="Nom" valeurs={valeurs} erreurs={erreurs} required maxLength={80} autoComplete="family-name" />
        <Champ
          nom="prenom"
          libelle="Prénom(s)"
          valeurs={valeurs}
          erreurs={erreurs}
          required
          maxLength={80}
          autoComplete="given-name"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Pastilles
          nom="sexe"
          libelle="Sexe"
          options={Object.entries(SEXES).map(([valeur, texte]) => ({ valeur, texte }))}
          valeurs={valeurs}
          erreurs={erreurs}
        />
        <Pastilles
          nom="licence"
          libelle="Licence"
          options={LICENCES.map((l) => ({ valeur: l, texte: l }))}
          valeurs={valeurs}
          erreurs={erreurs}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Champ
          nom="telephone"
          libelle="Téléphone (WhatsApp)"
          valeurs={valeurs}
          erreurs={erreurs}
          type="tel"
          required
          inputMode="tel"
          maxLength={30}
          autoComplete="tel"
          placeholder="620 12 34 56"
        />
        <Champ
          nom="email"
          libelle="E-mail (facultatif)"
          valeurs={valeurs}
          erreurs={erreurs}
          type="email"
          maxLength={120}
          autoComplete="email"
          placeholder="nom@exemple.com"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="departement" className={styles.libelle}>
          Département
        </label>
        <select
          id="departement"
          name="departement"
          defaultValue={valeurs.departement ?? ""}
          required
          aria-invalid={erreurs.departement ? true : undefined}
          aria-describedby={erreurs.departement ? "departement-erreur" : undefined}
          className={styles.champ}
        >
          <option value="" disabled>
            Choisir…
          </option>
          {DEPARTEMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <Erreur id="departement" message={erreurs.departement} />
      </div>

      {formationImposee ? (
        <div className="flex flex-col gap-2">
          <span className={styles.libelle}>Formation à suivre</span>
          <input type="hidden" name="formationId" value={formationImposee.id} />
          <div className="rounded-xl border border-primary/30 bg-primary/[0.06] px-4 py-3">
            <p className="font-semibold text-black">{formationImposee.titre}</p>
            <p className="text-[12px] text-black/50">
              {formationImposee.periode}
              {formationImposee.evenement && ` · ${formationImposee.evenement}`}
            </p>
          </div>
          <Erreur id="formationId" message={erreurs.formationId} />
        </div>
      ) : (
        formations && (
          <div className="flex flex-col gap-2">
            <label htmlFor="formationId" className={styles.libelle}>
              Formation à suivre
            </label>
            <select
              id="formationId"
              name="formationId"
              defaultValue={valeurs.formationId ?? ""}
              required
              aria-invalid={erreurs.formationId ? true : undefined}
              aria-describedby={erreurs.formationId ? "formationId-erreur" : undefined}
              className={styles.champ}
            >
              <option value="" disabled>
                {formations.length ? "Choisir une formation…" : "Aucune formation disponible"}
              </option>
              {formations.map((f) => {
                const complet = f.placesRestantes !== null && f.placesRestantes <= 0;
                const places =
                  f.placesRestantes === null
                    ? ""
                    : complet
                      ? " — complet"
                      : ` — ${f.placesRestantes} place${f.placesRestantes > 1 ? "s" : ""}`;
                return (
                  <option key={f.id} value={f.id} disabled={complet}>
                    {f.titre}
                    {f.evenement && ` (${f.evenement})`}
                    {places}
                  </option>
                );
              })}
            </select>
            <p className="ml-1 text-[11px] text-black/40">Une seule formation par personne.</p>
            <Erreur id="formationId" message={erreurs.formationId} />
          </div>
        )
      )}
    </div>
  );
}
