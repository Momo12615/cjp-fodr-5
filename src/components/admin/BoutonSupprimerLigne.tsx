"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

import { SuppressionForcee } from "@/components/admin/SuppressionForcee";
import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";

const bouton =
  "flex h-9 w-9 items-center justify-center rounded-full text-black/45 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-25";

/**
 * Bouton « Supprimer » d'une ligne de liste. Sans données liées : simple confirmation puis
 * `supprimer`. Avec des données liées (`forcee`) : fenêtre de suppression forcée où il faut
 * retaper `attendu`. Les actions redirigent en cas de succès, sinon renvoient l'erreur.
 */
export function BoutonSupprimerLigne({
  nom,
  messageSimple,
  supprimer,
  forcee,
  bloque,
}: {
  nom: string;
  messageSimple: string;
  supprimer: () => Promise<{ erreur?: string } | void>;
  forcee?: {
    attendu: string;
    consequences: string[];
    action: (confirmation: string) => Promise<{ erreur?: string } | void>;
  };
  /** Raison pour laquelle cet administrateur ne peut pas supprimer la ligne (bouton grisé). */
  bloque?: string;
}) {
  const [enCours, demarrer] = useTransition();
  const [fenetre, setFenetre] = useState(false);

  async function cliquer() {
    if (forcee) {
      setFenetre(true);
      return;
    }
    const ok = await confirmer({
      titre: `Supprimer ${nom} ?`,
      message: messageSimple,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    demarrer(async () => {
      const r = await supprimer();
      if (r?.erreur) notifier.erreur("Suppression impossible", r.erreur);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={cliquer}
        disabled={enCours || !!bloque}
        className={bouton}
        aria-label={`Supprimer ${nom}`}
        title={bloque ?? (forcee ? "Supprimer (données liées : confirmation renforcée)" : "Supprimer")}
      >
        <Trash2 size={16} />
      </button>
      {fenetre && forcee && (
        <Modal titre="Suppression définitive" sousTitre={nom} onFermer={() => setFenetre(false)} largeur="max-w-lg">
          <div className="text-left">
            <SuppressionForcee
              libelle="Suppression forcée"
              attendu={forcee.attendu}
              consequences={forcee.consequences}
              action={forcee.action}
              ouvertInitial
              onAnnuler={() => setFenetre(false)}
            />
          </div>
        </Modal>
      )}
    </>
  );
}
