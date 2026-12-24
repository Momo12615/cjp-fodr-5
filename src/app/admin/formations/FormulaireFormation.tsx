"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Presentation } from "lucide-react";

import { styles } from "@/components/ui/styles";
import type { ChampFormation, SaisieFormation } from "@/lib/formations";

import type { EtatFormulaireFormation } from "./actions";

type Action = (etat: EtatFormulaireFormation, formData: FormData) => Promise<EtatFormulaireFormation>;

const VIDE: SaisieFormation = {
  titre: "",
  description: "",
  dateDebut: "",
  dateFin: "",
  evenement: "",
  lieu: "",
  capacite: "",
  inscriptionsOuvertes: false,
};

export type FormateurChoix = { id: string; nom: string; specialite: string };

export function FormulaireFormation({
  action,
  initiale = VIDE,
  formateurs = [],
  formateursChoisis = [],
  editions = [],
  certificats = 0,
  libelleBouton,
  messageInitial,
}: {
  action: Action;
  initiale?: SaisieFormation;
  formateurs?: FormateurChoix[];
  formateursChoisis?: string[];
  /** Codes des éditions, proposés dans le champ « Événement ». */
  editions?: string[];
  /** Certificats déjà délivrés pour cette formation (modification seulement). */
  certificats?: number;
  libelleBouton: string;
  messageInitial?: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {
    saisie: initiale,
    formateurs: formateursChoisis,
    succes: messageInitial,
  });
  const coches = new Set(etat.formateurs ?? formateursChoisis);
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // La clé force le remontage des champs non contrôlés quand le serveur renvoie la saisie
  const cle = JSON.stringify([valeurs, etat.formateurs]);

  function champ(nom: ChampFormation, libelle: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) {
    const erreur = erreurs[nom];
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={nom} className={styles.libelle}>
          {libelle}
        </label>
        <input
          id={nom}
          name={nom}
          defaultValue={String(valeurs[nom as keyof SaisieFormation] ?? "")}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur ? `${nom}-erreur` : undefined}
          className={styles.champ}
          {...props}
        />
        {erreur && (
          <p id={`${nom}-erreur`} className={styles.erreurChamp}>
            {erreur}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={envoyer} key={cle} className="flex flex-col gap-6" noValidate>
      {etat.succes && !etat.erreurs && (
        <p role="status" className={styles.alerteSucces}>
          {etat.succes}
        </p>
      )}
      {erreurs.general && (
        <p role="alert" className={styles.alerteErreur}>
          {erreurs.general}
        </p>
      )}

      {champ("titre", "Intitulé de la formation", { required: true, maxLength: 250, placeholder: "Ex. Initiation à la Cybersécurité" })}

      <div className="flex flex-col gap-2">
        <label htmlFor="description" className={styles.libelle}>
          Description (facultatif)
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={2000}
          defaultValue={valeurs.description}
          aria-invalid={erreurs.description ? true : undefined}
          className={styles.champ}
          placeholder="Contenu, public visé, prérequis…"
        />
        {erreurs.description && <p className={styles.erreurChamp}>{erreurs.description}</p>}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {champ("dateDebut", "Date de début", { type: "date", required: true })}
        {champ("dateFin", "Date de fin", { type: "date", required: true })}
      </div>

      <datalist id="editions-forum">
        {editions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="grid gap-6 sm:grid-cols-3">
        {champ("evenement", "Événement (facultatif)", { maxLength: 40, placeholder: "Ex. FODR-6", list: "editions-forum" })}
        {champ("lieu", "Lieu (facultatif)", { maxLength: 120, placeholder: "Ex. Université de Labé" })}
        {champ("capacite", "Places (facultatif)", { type: "number", min: 1, max: 10000, inputMode: "numeric", placeholder: "Illimité" })}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={`${styles.libelle} mb-2`}>Formateurs (facultatif)</legend>
        {formateurs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-200 px-4 py-3 text-[13px] text-gray-500">
            Aucun formateur pour l&apos;instant.{" "}
            <Link href="/admin/formateurs?nouveau=1" className="font-bold text-primary hover:underline">
              Ajouter un formateur
            </Link>
          </p>
        ) : (
          <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {formateurs.map((f) => (
              <label
                key={f.id}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input type="checkbox" name="formateurs" value={f.id} defaultChecked={coches.has(f.id)} className="h-4 w-4 shrink-0 accent-primary" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-gray-800">{f.nom}</span>
                  <span className="block truncate text-[11px] text-gray-500">{f.specialite}</span>
                </span>
              </label>
            ))}
          </div>
        )}
        <p className="ml-1 inline-flex items-center gap-1.5 text-[11px] text-gray-400">
          <Presentation size={12} /> Ils servent aussi aux affiches « Formation » du Flasher.
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
        <input
          type="checkbox"
          name="inscriptionsOuvertes"
          defaultChecked={valeurs.inscriptionsOuvertes}
          className="h-5 w-5 accent-primary"
        />
        <span className="text-sm font-semibold text-gray-700">Inscriptions ouvertes au public</span>
      </label>

      {certificats > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] px-4 py-3">
          <input type="checkbox" name="majCertificats" className="mt-0.5 h-5 w-5 accent-primary" />
          <span className="text-sm text-black/70">
            <span className="font-semibold text-black">Reporter sur les certificats déjà délivrés</span>
            <span className="block text-[12px] text-black/50">
              {certificats} certificat{certificats > 1 ? "s" : ""} : à cocher pour corriger une erreur dans l&apos;intitulé, les
              dates ou l&apos;événement. Sinon, ils restent tels qu&apos;ils ont été délivrés.
            </span>
          </span>
        </label>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-6">
        <Link href="/admin/formations" scroll={false} className={styles.boutonSecondaire}>
          Annuler
        </Link>
        <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
          {enCours ? "Enregistrement…" : libelleBouton}
        </button>
      </div>
    </form>
  );
}
