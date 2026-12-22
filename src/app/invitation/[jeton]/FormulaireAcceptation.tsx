"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { LONGUEUR_MIN_MOT_DE_PASSE } from "@/lib/auth/regles";

import { accepterInvitation, type EtatAcceptation } from "./actions";

export function FormulaireAcceptation({ jeton, email, nom }: { jeton: string; email: string; nom: string }) {
  const [etat, envoyer, enCours] = useActionState<EtatAcceptation, FormData>(accepterInvitation.bind(null, jeton), { nom });
  const [voir, setVoir] = useState(false);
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

        {(["motDePasse", "confirmation"] as const).map((champ) => (
          <div key={champ} className="space-y-2">
            <label htmlFor={champ} className={styles.libelle}>
              {champ === "motDePasse" ? "Mot de passe" : "Confirmation"}
            </label>
            <div className="group relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors group-focus-within:text-primary">
                <Lock size={18} />
              </span>
              <input
                id={champ}
                name={champ}
                type={voir ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={LONGUEUR_MIN_MOT_DE_PASSE}
                maxLength={200}
                placeholder={champ === "motDePasse" ? `${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins` : "Retapez le mot de passe"}
                aria-invalid={erreurs[champ] ? true : undefined}
                className={`${styles.champ} ${styles.champAvecIcone} pr-12`}
              />
              {champ === "motDePasse" && (
                <button
                  type="button"
                  onClick={() => setVoir(!voir)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors hover:text-primary"
                  aria-label={voir ? "Masquer les mots de passe" : "Afficher les mots de passe"}
                >
                  {voir ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              )}
            </div>
            {erreurs[champ] && <p className={styles.erreurChamp}>{erreurs[champ]}</p>}
          </div>
        ))}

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
