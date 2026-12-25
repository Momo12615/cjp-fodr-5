"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, MapPin, Send, UserPlus } from "lucide-react";

import { ChampsCandidat, type ChoixFormation } from "@/components/inscription/ChampsCandidat";
import { styles } from "@/components/ui/styles";
import { SAISIE_VIDE } from "@/lib/candidats";

import { inscrirePublic, type Confirmation, type EtatInscriptionPublique } from "./actions";
import { CHAMP_PIEGE } from "./piege";

function Formulaire({
  code,
  formations,
  formationImposee,
  onInscrit,
}: {
  code: string;
  formations: ChoixFormation[];
  formationImposee?: ChoixFormation;
  onInscrit: (c: Confirmation) => void;
}) {
  const [etat, envoyer, enCours] = useActionState<EtatInscriptionPublique, FormData>(
    async (precedent, formData) => {
      const suivant = await inscrirePublic(code, precedent, formData);
      if (suivant.confirmation) onInscrit(suivant.confirmation);
      return suivant;
    },
    { saisie: SAISIE_VIDE },
  );
  const valeurs = etat.saisie ?? SAISIE_VIDE;
  const erreurs = etat.erreurs ?? {};

  // Le bouton est en bas : sur téléphone, un refus affiché en haut du formulaire passerait inaperçu.
  const alerte = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (etat.erreurs?.general) alerte.current?.scrollIntoView({ block: "center" });
  }, [etat]);

  return (
    <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-6" noValidate>
      {erreurs.general && (
        <p ref={alerte} role="alert" className={styles.alerteErreur}>
          {erreurs.general}
        </p>
      )}

      <ChampsCandidat valeurs={valeurs} erreurs={erreurs} formations={formations} formationImposee={formationImposee} />

      {/* Piège à robots : hors écran, ignoré par les lecteurs d'écran et le clavier. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={CHAMP_PIEGE}>Ne pas remplir</label>
        <input id={CHAMP_PIEGE} name={CHAMP_PIEGE} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="flex flex-col gap-3 border-t border-black/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-black/45">
          Vos informations servent uniquement à l&apos;organisation de la formation et ne sont jamais publiées.
        </p>
        <button
          type="submit"
          disabled={enCours}
          className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-7 py-3 text-[12px] font-black uppercase tracking-[0.2em] disabled:opacity-60"
        >
          <Send size={15} /> {enCours ? "Envoi…" : "M'inscrire"}
        </button>
      </div>
    </form>
  );
}

function Merci({ c, onAutre }: { c: Confirmation; onAutre: () => void }) {
  return (
    <div role="status" className="flex flex-col items-center text-center">
      <CheckCircle2 className="text-green-600" size={56} strokeWidth={1.6} />
      <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-green-700">Inscription confirmée</p>
      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-black md:text-3xl">Merci, {c.nom} !</h2>
      <p className="mt-4 text-sm text-black/60">Vous êtes inscrit(e) à la formation</p>
      <p className="mt-1 text-lg font-bold italic text-black">« {c.formation} »</p>
      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-black/60">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={15} className="text-primary" /> {c.periode}
          {c.evenement && ` · ${c.evenement}`}
        </span>
        {c.lieu && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={15} className="text-primary" /> {c.lieu}
          </span>
        )}
      </div>
      <p className="mt-6 max-w-md text-[13px] text-black/45">
        Une seule formation par personne. À bientôt !
      </p>
      <button type="button" onClick={onAutre} className={`${styles.boutonSecondaire} mt-8`}>
        <UserPlus size={15} /> Inscrire une autre personne
      </button>
    </div>
  );
}

export function FormulaireInscription(props: { code: string; formations: ChoixFormation[]; formationImposee?: ChoixFormation }) {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  // Change à chaque nouvelle inscription : le formulaire repart à vide.
  const [tour, setTour] = useState(0);

  if (confirmation) {
    return (
      <Merci
        c={confirmation}
        onAutre={() => {
          setConfirmation(null);
          setTour((t) => t + 1);
        }}
      />
    );
  }
  return <Formulaire key={tour} {...props} onInscrit={setConfirmation} />;
}
