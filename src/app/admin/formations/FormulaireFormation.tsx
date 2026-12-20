"use client";

import Link from "next/link";
import { useActionState } from "react";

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

export function FormulaireFormation({
  action,
  initiale = VIDE,
  libelleBouton,
  messageInitial,
}: {
  action: Action;
  initiale?: SaisieFormation;
  libelleBouton: string;
  messageInitial?: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, { saisie: initiale, succes: messageInitial });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // La clé force le remontage des champs non contrôlés quand le serveur renvoie la saisie
  const cle = JSON.stringify(valeurs);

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
    <form action={envoyer} key={cle} className={`${styles.carte} flex flex-col gap-6 p-6 md:p-8`} noValidate>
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

      <div className="grid gap-6 sm:grid-cols-3">
        {champ("evenement", "Événement (facultatif)", { maxLength: 40, placeholder: "Ex. FODR-4" })}
        {champ("lieu", "Lieu (facultatif)", { maxLength: 120, placeholder: "Ex. Université de Labé" })}
        {champ("capacite", "Places (facultatif)", { type: "number", min: 1, max: 10000, inputMode: "numeric", placeholder: "Illimité" })}
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
        <input
          type="checkbox"
          name="inscriptionsOuvertes"
          defaultChecked={valeurs.inscriptionsOuvertes}
          className="h-5 w-5 accent-primary"
        />
        <span className="text-sm font-semibold text-gray-700">Inscriptions ouvertes au public</span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-6">
        <Link href="/admin/formations" className={styles.boutonSecondaire}>
          Annuler
        </Link>
        <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
          {enCours ? "Enregistrement…" : libelleBouton}
        </button>
      </div>
    </form>
  );
}
