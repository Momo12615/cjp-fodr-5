"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { LONGUEUR_MIN_MOT_DE_PASSE } from "@/lib/auth/regles";

/** Nouveau mot de passe et confirmation (invitation, mot de passe oublié). */
export function ChampsMotDePasse({ erreurs }: { erreurs: { motDePasse?: string; confirmation?: string } }) {
  const [voir, setVoir] = useState(false);
  return (
    <>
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
    </>
  );
}
