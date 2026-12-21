"use client";

import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";
import { Trash } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { ChampsCandidat } from "@/components/inscription/ChampsCandidat";
import { styles } from "@/components/ui/styles";
import type { SaisieCandidat } from "@/lib/candidats";

import { modifierCandidat, supprimerCandidat, type EtatFormulaireCandidat } from "../actions";

/** Formulaire de la fiche : identité, contact, études ; report du nom sur les certificats. */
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

  return (
    <form action={envoyer} key={cle} className="flex flex-col gap-5" noValidate>
      {erreurs.general && (
        <p role="alert" className={styles.alerteErreur}>
          {erreurs.general}
        </p>
      )}

      <ChampsCandidat valeurs={{ ...valeurs, majCertificats: "" }} erreurs={erreurs} />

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

  async function supprimer() {
    const ok = await confirmer({
      titre: "Supprimer ce candidat ?",
      message: `${nom} et ses inscriptions seront supprimés définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    demarrer(async () => {
      const r = await supprimerCandidat(id);
      if (r?.erreur) notifier.erreur("Suppression impossible", r.erreur);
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
    </div>
  );
}
