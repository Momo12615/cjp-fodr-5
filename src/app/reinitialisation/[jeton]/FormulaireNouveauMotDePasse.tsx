"use client";

import { useActionState } from "react";
import { Mail } from "lucide-react";

import { ChampsMotDePasse } from "@/components/auth/ChampsMotDePasse";
import { styles } from "@/components/ui/styles";

import { changerMotDePasse, type EtatChangement } from "./actions";

export function FormulaireNouveauMotDePasse({ jeton, email }: { jeton: string; email: string }) {
  const [etat, envoyer, enCours] = useActionState<EtatChangement, FormData>(changerMotDePasse.bind(null, jeton), {});
  const erreurs = etat.erreurs ?? {};

  return (
    <form action={envoyer} className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm md:p-10" noValidate>
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="email" className={styles.libelle}>
            Compte
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30">
              <Mail size={18} />
            </span>
            {/* Lu par les gestionnaires de mots de passe pour mettre à jour le bon compte */}
            <input id="email" type="email" value={email} readOnly autoComplete="username" className={`${styles.champ} ${styles.champAvecIcone} text-black/60`} />
          </div>
        </div>
        <ChampsMotDePasse erreurs={erreurs} />
        <p className="text-[12px] text-black/45">Tous vos appareils seront déconnectés.</p>
        <div>
          <button type="submit" disabled={enCours} className="btn-primary mt-2 w-full rounded-full py-3.5 text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
            {enCours ? "Enregistrement…" : "Enregistrer"}
          </button>
          {erreurs.general && (
            <p role="alert" className="mt-4 text-center text-xs font-bold text-red-500">
              {erreurs.general}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
