"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Trash } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { styles } from "@/components/ui/styles";
import type { SaisieCandidat } from "@/lib/candidats";

import { modifierCandidat, supprimerCandidat, type EtatFormulaireCandidat } from "../actions";

/** Formulaire de la fiche : identité et contact, report du nom sur les certificats. */
function FormulaireCandidat({
  id,
  initiale,
  certificats,
  onAnnuler,
}: {
  id: string;
  initiale: SaisieCandidat;
  certificats: number;
  onAnnuler: () => void;
}) {
  const action = modifierCandidat.bind(null, id);
  const [etat, envoyer, enCours] = useActionState<EtatFormulaireCandidat, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};
  const cle = JSON.stringify(valeurs);

  function champ(nom: keyof Omit<SaisieCandidat, "majCertificats">, libelle: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) {
    const erreur = erreurs[nom];
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={nom} className={styles.libelle}>
          {libelle}
        </label>
        <input
          id={nom}
          name={nom}
          defaultValue={valeurs[nom]}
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
    <form action={envoyer} key={cle} className="flex flex-col gap-5" noValidate>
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

      <div className="grid gap-5 sm:grid-cols-2">
        {champ("prenom", "Prénom(s)", { required: true, maxLength: 80, autoComplete: "off" })}
        {champ("nom", "Nom", { maxLength: 80, autoComplete: "off" })}
        {champ("email", "E-mail (facultatif)", { type: "email", maxLength: 120, placeholder: "nom@exemple.com" })}
        {champ("telephone", "Téléphone (facultatif)", { type: "tel", maxLength: 30, placeholder: "+224 6XX XX XX XX" })}
      </div>

      {certificats > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] px-4 py-3">
          <input type="checkbox" name="majCertificats" defaultChecked={valeurs.majCertificats} className="mt-0.5 h-5 w-5 accent-primary" />
          <span className="text-sm text-black/70">
            <span className="font-semibold text-black">Reporter le nom sur ses certificats</span>
            <span className="block text-[12px] text-black/50">
              {certificats} certificat{certificats > 1 ? "s" : ""} : le PDF et la page de vérification afficheront le nouveau
              nom. Le code reste le même.
            </span>
          </span>
        </label>
      )}

      <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
        <button type="button" onClick={onAnnuler} className={styles.boutonSecondaire}>
          Annuler
        </button>
        <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}

/** Fenêtre de modification de la fiche ; la fermer revient à la fiche. */
export function FenetreCandidat(props: { id: string; nom: string; initiale: SaisieCandidat; certificats: number }) {
  const router = useRouter();
  const fermer = () => router.replace(`/admin/candidats/${props.id}`, { scroll: false });
  return (
    <Modal titre="Modifier la fiche" sousTitre={props.nom} onFermer={fermer} largeur="max-w-2xl">
      <FormulaireCandidat id={props.id} initiale={props.initiale} certificats={props.certificats} onAnnuler={fermer} />
    </Modal>
  );
}

/** Suppression, seulement pour un candidat sans certificat. */
export function SuppressionCandidat({ id, nom, certificats }: { id: string; nom: string; certificats: number }) {
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);

  function supprimer() {
    if (!window.confirm(`Supprimer définitivement ${nom} et ses inscriptions ?`)) return;
    setErreur(null);
    demarrer(async () => {
      const r = await supprimerCandidat(id);
      if (r?.erreur) setErreur(r.erreur);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={supprimer}
        disabled={enCours || certificats > 0}
        title={certificats > 0 ? "Impossible : ce candidat a des certificats" : undefined}
        className={styles.boutonDanger}
      >
        <Trash size={15} /> Supprimer le candidat
      </button>
      {certificats > 0 && (
        <p className="text-[12px] text-black/45">
          Un candidat qui a des certificats ne peut pas être supprimé : ils doivent rester vérifiables.
        </p>
      )}
      {erreur && (
        <p role="alert" className={styles.alerteErreur}>
          {erreur}
        </p>
      )}
    </div>
  );
}
