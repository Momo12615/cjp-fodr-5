"use client";

import { useTransition } from "react";
import { Lock, LockOpen, Trash } from "lucide-react";

import { confirmer, notifier } from "@/components/ui/Notifications";
import { SuppressionForcee } from "@/components/admin/SuppressionForcee";
import { styles } from "@/components/ui/styles";

import { consequencesSuppression } from "../consequences";
import { basculerInscriptions, supprimerFormation, supprimerFormationForce } from "../actions";

export function ActionsFormation({
  id,
  titre,
  ouvertes,
  inscrits,
  certificats,
  superAdmin,
}: {
  id: string;
  titre: string;
  ouvertes: boolean;
  inscrits: number;
  certificats: number;
  superAdmin: boolean;
}) {
  const [enCours, demarrer] = useTransition();

  function basculer() {
    demarrer(async () => {
      try {
        await basculerInscriptions(id, !ouvertes);
        if (ouvertes) notifier.info("Inscriptions fermées", titre);
        else notifier.succes("Inscriptions ouvertes", titre);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  async function supprimer() {
    const ok = await confirmer({
      titre: "Supprimer cette formation ?",
      message: `« ${titre} » sera supprimée définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    demarrer(async () => {
      const r = await supprimerFormation(id);
      if (r?.erreur) notifier.erreur("Suppression impossible", r.erreur);
    });
  }

  return (
    <section className={`${styles.carte} flex flex-col gap-4`}>
      <div>
        <h2 className={styles.titreCarte}>Inscriptions</h2>
        <p className={styles.sousTitreCarte}>
          {inscrits} inscrit{inscrits > 1 ? "s" : ""} · actuellement {ouvertes ? "ouvertes au public" : "fermées"}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={basculer} disabled={enCours} className={ouvertes ? styles.boutonSecondaire : styles.boutonPrincipal}>
          {ouvertes ? <Lock size={16} /> : <LockOpen size={16} />}
          {ouvertes ? "Fermer les inscriptions" : "Ouvrir les inscriptions"}
        </button>
        <button
          type="button"
          onClick={supprimer}
          disabled={enCours || inscrits > 0}
          title={inscrits > 0 ? "Impossible : cette formation a des inscrits" : undefined}
          className={styles.boutonDanger}
        >
          <Trash size={16} /> Supprimer
        </button>
      </div>

      {inscrits > 0 && (
        <p className="text-xs font-semibold text-slate-400">
          {superAdmin
            ? "Une formation qui a des inscrits ne se supprime qu'en suppression forcée (il faut retaper son intitulé)."
            : "Seul un super-admin peut supprimer une formation qui a des inscrits."}{" "}
          Pour seulement arrêter les inscriptions, fermez-les.
        </p>
      )}

      {superAdmin && inscrits > 0 && (
        <SuppressionForcee
          libelle="Suppression forcée"
          attendu={titre}
          consequences={consequencesSuppression(titre, inscrits, certificats)}
          action={supprimerFormationForce.bind(null, id)}
        />
      )}
    </section>
  );
}
