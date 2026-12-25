"use client";

import { useActionState } from "react";
import { Mail, User } from "lucide-react";

import { ChampsMotDePasse } from "@/components/auth/ChampsMotDePasse";
import { styles } from "@/components/ui/styles";

import { accepterInvitation, type EtatAcceptation } from "./actions";

export function FormulaireAcceptation({ jeton, email, nom }: { jeton: string; email: string; nom: string }) {
  const [etat, envoyer, enCours] = useActionState<EtatAcceptation, FormData>(accepterInvitation.bind(null, jeton), { nom });
  const erreurs = etat.erreurs ?? {};

  return (
    <form action={envoyer} className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm md:p-10" noValidate>
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="email" className={styles.libelle}>
            Identifiant
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30">
              <Mail size={18} />
            </span>
            {/* Lu par les gestionnaires de mots de passe pour enregistrer l'identifiant */}
            <input id="email" type="email" value={email} readOnly autoComplete="username" className={`${styles.champ} ${styles.champAvecIcone} text-black/60`} />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="nom" className={styles.libelle}>
            Nom affiché
          </label>
          <div className="group relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors group-focus-within:text-primary">
              <User size={18} />
            </span>
            <input
              id="nom"
              name="nom"
              defaultValue={etat.nom ?? nom}
              key={etat.nom}
              required
              maxLength={80}
              autoComplete="name"
              aria-invalid={erreurs.nom ? true : undefined}
              className={`${styles.champ} ${styles.champAvecIcone}`}
            />
          </div>
          {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
        </div>

        <ChampsMotDePasse erreurs={erreurs} />

        <div>
          <button
            type="submit"
            disabled={enCours}
            className="btn-primary mt-2 w-full rounded-full py-3.5 text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enCours ? "Création du compte…" : "Créer mon compte"}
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
