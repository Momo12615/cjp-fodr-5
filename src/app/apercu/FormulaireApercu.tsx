"use client";

import { useRef, useState, type FormEvent } from "react";

import { styles } from "@/components/ui/styles";
import { LIMITES } from "@/lib/apercu";

type Rapport = {
  tailleNom: number;
  lignesNom: number;
  tailleTexte: number;
  lignesTexte: number;
  deborde: boolean;
};

const VALEURS_DEPART = {
  nom: "Elhadj Mamadou Alpha Oumar Diallo Barry",
  formation: "Initiation à la Cybersécurité",
  debut: "2026-05-15",
  fin: "2026-05-16",
  evenement: "FODR-4",
};

const champ = styles.champ;

export default function FormulaireApercu() {
  const [urlPdf, setUrlPdf] = useState<string | null>(null);
  const [rapport, setRapport] = useState<Rapport | null>(null);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [chargement, setChargement] = useState(false);
  const formulaire = useRef<HTMLFormElement>(null);

  async function generer(e: FormEvent) {
    e.preventDefault();
    if (!formulaire.current) return;
    setChargement(true);
    setErreurs([]);
    const params = new URLSearchParams();
    for (const [cle, valeur] of new FormData(formulaire.current)) params.set(cle, String(valeur));

    try {
      const reponse = await fetch(`/api/apercu?${params}`);
      if (!reponse.ok) {
        const corps = await reponse.json().catch(() => ({ erreurs: [`Erreur ${reponse.status}`] }));
        setErreurs(corps.erreurs ?? [`Erreur ${reponse.status}`]);
        return;
      }
      setRapport(JSON.parse(reponse.headers.get("X-Mise-En-Page") ?? "null"));
      const blob = await reponse.blob();
      setUrlPdf((precedente) => {
        if (precedente) URL.revokeObjectURL(precedente);
        return URL.createObjectURL(blob);
      });
    } catch {
      setErreurs(["Le serveur ne répond pas."]);
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-[320px_1fr]">
      <form ref={formulaire} onSubmit={generer} className="flex flex-col gap-3">
        <label className={`flex flex-col gap-2 ${styles.libelle}`}>
          Nom complet
          <input name="nom" defaultValue={VALEURS_DEPART.nom} maxLength={LIMITES.nom} required className={champ} />
        </label>
        <label className={`flex flex-col gap-2 ${styles.libelle}`}>
          Formation
          <textarea
            name="formation"
            defaultValue={VALEURS_DEPART.formation}
            maxLength={LIMITES.formation}
            rows={3}
            required
            className={champ}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={`flex flex-col gap-2 ${styles.libelle}`}>
            Début
            <input type="date" name="debut" defaultValue={VALEURS_DEPART.debut} required className={champ} />
          </label>
          <label className={`flex flex-col gap-2 ${styles.libelle}`}>
            Fin
            <input type="date" name="fin" defaultValue={VALEURS_DEPART.fin} required className={champ} />
          </label>
        </div>
        <label className={`flex flex-col gap-2 ${styles.libelle}`}>
          Événement (facultatif)
          <input name="evenement" defaultValue={VALEURS_DEPART.evenement} maxLength={LIMITES.evenement} className={champ} />
        </label>
        <button
          type="submit"
          disabled={chargement}
          className={styles.boutonPrincipal}
        >
          {chargement ? "Génération…" : "Générer l’aperçu"}
        </button>

        {erreurs.length > 0 && (
          <ul role="alert" className={styles.alerteErreur}>
            {erreurs.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        {rapport && (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-2xl border border-slate-100 bg-white p-4 text-sm shadow-sm">
            <dt className="text-slate-400">Nom</dt>
            <dd>
              {rapport.tailleNom} pt, {rapport.lignesNom} ligne{rapport.lignesNom > 1 ? "s" : ""}
            </dd>
            <dt className="text-slate-400">Texte</dt>
            <dd>
              {rapport.tailleTexte} pt, {rapport.lignesTexte} lignes
            </dd>
            {rapport.deborde && (
              <dd className="col-span-2 font-medium text-red-700">⚠ Le texte déborde malgré la réduction.</dd>
            )}
          </dl>
        )}
      </form>

      <div className="min-h-[70vh] overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
        {urlPdf ? (
          <iframe src={urlPdf} title="Aperçu du certificat" className="h-full min-h-[70vh] w-full" />
        ) : (
          <p className="p-6 text-sm text-slate-400">
            {chargement ? "Génération de l’aperçu…" : "Cliquez sur « Générer l’aperçu » pour afficher le certificat."}
          </p>
        )}
      </div>
    </div>
  );
}
