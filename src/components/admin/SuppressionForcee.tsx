"use client";

import { useId, useState, useTransition } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";

import { notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { confirmationValide } from "@/lib/confirmation";

/**
 * Suppression forcée (admins, confirmation par saisie) : un bouton qui déplie une zone rouge expliquant ce qui
 * sera effacé, où il faut retaper `attendu` (nom ou intitulé) avant de confirmer. L'action
 * redirige en cas de succès ; sinon elle renvoie un message d'erreur.
 */
export function SuppressionForcee({
  libelle,
  attendu,
  consequences,
  action,
  ouvertInitial = false,
  onAnnuler,
}: {
  libelle: string;
  attendu: string;
  consequences: string[];
  action: (confirmation: string) => Promise<{ erreur?: string } | void>;
  /** Déplié d'emblée (dans une fenêtre ouverte depuis une liste). */
  ouvertInitial?: boolean;
  /** Appelé par « Annuler » (ex. fermer la fenêtre). */
  onAnnuler?: () => void;
}) {
  const [ouvert, setOuvert] = useState(ouvertInitial);
  const [saisie, setSaisie] = useState("");
  const [enCours, demarrer] = useTransition();
  const id = useId();
  const valide = confirmationValide(saisie, attendu);

  function confirmer() {
    // En cas de succès, l'action redirige (Next gère la navigation) ; sinon elle renvoie l'erreur.
    demarrer(async () => {
      const r = await action(saisie);
      if (r?.erreur) notifier.erreur("Rien n'a été supprimé", r.erreur);
    });
  }

  if (!ouvert) {
    return (
      <button type="button" onClick={() => setOuvert(true)} className={`${styles.boutonDanger} w-fit`}>
        <AlertTriangle size={15} /> {libelle}…
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-red-200 bg-red-50/60 p-4">
      <p className="flex items-center gap-2 text-sm font-extrabold text-red-700">
        <AlertTriangle size={16} /> {libelle} : action définitive
      </p>
      <ul className="ml-5 list-disc text-[13px] text-red-800/80">
        {consequences.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <label htmlFor={id} className="text-[12px] font-semibold text-red-800">
        Pour confirmer, tapez <span className="font-extrabold">« {attendu} »</span>
      </label>
      <input
        id={id}
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        className={`${styles.champ} border-red-200 bg-white`}
      />
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setOuvert(false);
            setSaisie("");
            onAnnuler?.();
          }}
          disabled={enCours}
          className={styles.boutonSecondaire}
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={confirmer}
          disabled={!valide || enCours}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3 text-[12px] font-bold uppercase tracking-[0.15em] text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={15} /> {enCours ? "Suppression…" : "Supprimer définitivement"}
        </button>
      </div>
    </div>
  );
}
