"use client";

import { useState, useTransition } from "react";
import { Lock, LockOpen, Trash } from "lucide-react";

import { styles } from "@/components/ui/styles";

import { basculerInscriptions, supprimerFormation } from "../actions";

export function ActionsFormation({
  id,
  titre,
  ouvertes,
  inscrits,
}: {
  id: string;
  titre: string;
  ouvertes: boolean;
  inscrits: number;
}) {
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);

  function basculer() {
    setErreur(null);
    demarrer(() => basculerInscriptions(id, !ouvertes));
  }

  function supprimer() {
    if (!window.confirm(`Supprimer définitivement la formation « ${titre} » ?`)) return;
    setErreur(null);
    demarrer(async () => {
      const r = await supprimerFormation(id);
      if (r?.erreur) setErreur(r.erreur);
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
          Une formation qui a des inscrits ne peut pas être supprimée : fermez plutôt les inscriptions.
        </p>
      )}
      {erreur && (
        <p role="alert" className={styles.alerteErreur}>
          {erreur}
        </p>
      )}
    </section>
  );
}
