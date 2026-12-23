"use client";

import { useOptimistic, useTransition } from "react";
import { Award, Ban, Check, Download, Lock, RotateCcw } from "lucide-react";

import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";

import { basculerTelechargements, changerRevocation, choisirModele, delivrerFormation, delivrerInscription } from "./actions";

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

/**
 * Bouton « Délivrer » : pour toute une formation (formationId) ou une seule inscription (inscriptionId).
 * Demande confirmation, en prévenant si la formation n'est pas terminée.
 */
export function BoutonDelivrer({
  formationId,
  inscriptionId,
  nombre = 1,
  titre,
  enCours: formationEnCours = false,
  compact = false,
}: {
  formationId?: string;
  inscriptionId?: string;
  nombre?: number;
  titre: string;
  enCours?: boolean;
  compact?: boolean;
}) {
  const [enCours, demarrer] = useTransition();
  const pluriel = nombre > 1;

  async function delivrer() {
    const avertissement = formationEnCours ? " Attention : la formation n'est pas encore terminée." : "";
    const ok = await confirmer({
      titre: pluriel ? `Délivrer ${nombre} certificats ?` : "Délivrer le certificat ?",
      message:
        `« ${titre} » : le nom actuel du candidat sera imprimé et un code unique attribué. ` +
        `Le certificat sera aussitôt trouvable par la recherche de l'accueil.${avertissement}`,
      libelleConfirmer: "Délivrer",
    });
    if (!ok) return;
    demarrer(async () => {
      try {
        const r = inscriptionId ? await delivrerInscription(inscriptionId) : await delivrerFormation(formationId!);
        if (!r.ok) notifier.erreur("Rien n'a été délivré", r.erreur);
        else if (r.nombre === 0) notifier.info("Rien à délivrer", "Ces inscriptions ont déjà leur certificat.");
        else
          notifier.succes(
            r.nombre > 1 ? `${r.nombre} certificats délivrés` : "Certificat délivré",
            "Ils sont maintenant trouvables depuis l'accueil.",
          );
      } catch {
        notifier.erreur("Rien n'a été délivré", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={delivrer}
      disabled={enCours}
      className={compact
          ? "inline-flex items-center gap-1.5 rounded-full bg-black px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-primary hover:bg-black/85 disabled:opacity-50"
          : styles.boutonPrincipal}
    >
      <Award size={compact ? 13 : 15} />
      {enCours ? "Délivrance…" : pluriel ? `Délivrer (${nombre})` : "Délivrer le certificat"}
    </button>
  );
}

/** Révoquer un certificat (ou le rétablir) depuis la fiche candidat. */
export function BoutonRevocation({ code, nom, revoque }: { code: string; nom: string; revoque: boolean }) {
  const [enCours, demarrer] = useTransition();

  async function basculer() {
    const ok = await confirmer(
      revoque
        ? {
            titre: "Rétablir ce certificat ?",
            message: `Le certificat ${code} de ${nom} redevient trouvable, téléchargeable et valide à la vérification.`,
            libelleConfirmer: "Rétablir",
          }
        : {
            titre: "Révoquer ce certificat ?",
            message: `Le certificat ${code} de ${nom} ne sera plus trouvable ni téléchargeable, et son QR code affichera « Certificat révoqué ». Vous pourrez le rétablir.`,
            libelleConfirmer: "Révoquer",
            danger: true,
          },
    );
    if (!ok) return;
    demarrer(async () => {
      try {
        const r = await changerRevocation(code, !revoque);
        if (r.erreur) notifier.erreur("Rien n'a changé", r.erreur);
        else if (revoque) notifier.succes("Certificat rétabli", code);
        else notifier.info("Certificat révoqué", code);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={basculer}
      disabled={enCours}
      className={`inline-flex items-center gap-1 text-[12px] font-bold hover:underline disabled:opacity-50 ${revoque ? "text-green-700" : "text-red-600"}`}
    >
      {revoque ? <RotateCcw size={12} /> : <Ban size={12} />}
      {enCours ? "…" : revoque ? "Rétablir" : "Révoquer"}
    </button>
  );
}
