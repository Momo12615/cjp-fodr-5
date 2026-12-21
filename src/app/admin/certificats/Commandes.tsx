"use client";

import { useOptimistic, useTransition } from "react";
import { Check, Download, Lock } from "lucide-react";

import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";

import { basculerTelechargements, choisirModele } from "./actions";

/** Interrupteur : téléchargement des certificats ouvert ou fermé sur l'accueil. */
export function InterrupteurTelechargements({ ouverts }: { ouverts: boolean }) {
  const [enCours, demarrer] = useTransition();
  const [affiche, setAffiche] = useOptimistic(ouverts);

  async function basculer() {
    const suivant = !affiche;
    if (
      !suivant &&
      !(await confirmer({
        titre: "Fermer le téléchargement des certificats ?",
        message: "Les participants verront « Téléchargement bientôt » sur l'accueil. La recherche et la vérification restent actives.",
        libelleConfirmer: "Fermer",
        danger: true,
      }))
    ) {
      return;
    }
    demarrer(async () => {
      setAffiche(suivant);
      try {
        await basculerTelechargements(suivant);
        if (suivant) notifier.succes("Téléchargements ouverts", "Les certificats sont téléchargeables depuis l'accueil.");
        else notifier.info("Téléchargements fermés", "Le bouton « Télécharger » est masqué sur l'accueil.");
      } catch {
        notifier.erreur("Le réglage n'a pas été enregistré", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            affiche ? "bg-green-50 text-green-600" : "bg-slate-100 text-slate-500"
          }`}
        >
          {affiche ? <Download size={20} /> : <Lock size={20} />}
        </span>
        <div>
          <p className="font-extrabold text-black">{affiche ? "Téléchargements ouverts" : "Téléchargements fermés"}</p>
          <p className="text-[12px] text-black/45">
            {affiche
              ? "Les participants trouvent et téléchargent leur certificat depuis l'accueil."
              : "La recherche et la vérification restent actives ; le bouton « Télécharger » est remplacé par « bientôt »."}
          </p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={affiche}
        aria-label="Autoriser le téléchargement des certificats"
        onClick={basculer}
        disabled={enCours}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
          affiche ? "bg-green-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[left] ${affiche ? "left-7" : "left-1"}`}
        />
      </button>
    </div>
  );
}

/** Bouton « Utiliser ce modèle » d'une carte de modèle. */
export function BoutonModele({ id, actif }: { id: string; actif: boolean }) {
  const [enCours, demarrer] = useTransition();
  if (actif) {
    return (
      <span className={`${styles.pastille} ${styles.pastilleSucces}`}>
        <Check size={12} /> Utilisé sur l&apos;accueil
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() =>
        demarrer(async () => {
          try {
            await choisirModele(id);
            notifier.succes("Modèle enregistré", "Il sert désormais à tous les certificats téléchargés.");
          } catch {
            notifier.erreur("Le modèle n'a pas été enregistré", "Vérifiez la connexion et réessayez.");
          }
        })
      }
      className={styles.boutonPrincipal}
    >
      {enCours ? "Enregistrement…" : "Utiliser ce modèle"}
    </button>
  );
}
