"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";

import { styles } from "@/components/ui/styles";

import { seConnecter } from "./actions";

/** Carte de connexion, d'après la page Login du site CJP. */
export function FormulaireConnexion({ suite }: { suite?: string }) {
  const [etat, envoyer, enCours] = useActionState(seConnecter, {});
  const [voir, setVoir] = useState(false);

  return (
    <form action={envoyer} className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm md:p-10">
      <input type="hidden" name="suite" value={suite ?? ""} />
      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="email" className={styles.libelle}>
            Identifiant
          </label>
          <div className="group relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors group-focus-within:text-primary">
              <User size={18} />
            </span>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              defaultValue={etat.email}
              placeholder="votre e-mail"
              className={`${styles.champ} ${styles.champAvecIcone}`}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="motDePasse" className={styles.libelle}>
            Mot de passe
          </label>
          <div className="group relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors group-focus-within:text-primary">
              <Lock size={18} />
            </span>
            <input
              id="motDePasse"
              name="motDePasse"
              type={voir ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className={`${styles.champ} ${styles.champAvecIcone} pr-12`}
            />
            <button
              type="button"
              onClick={() => setVoir(!voir)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors hover:text-primary"
              aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {voir ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div>
          <button
            type="submit"
            disabled={enCours}
            className="btn-primary mt-4 w-full rounded-full py-3.5 text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enCours ? "Connexion en cours..." : "Se connecter"}
          </button>
          {etat.erreur && (
            <p role="alert" className="mt-4 text-center text-xs font-bold text-red-500">
              {etat.erreur}
            </p>
          )}
          <p className="mt-5 text-center">
            <Link href="/mot-de-passe-oublie" className="text-[12px] font-bold text-black/50 hover:text-primary">
              Mot de passe oublié ?
            </Link>
          </p>
        </div>
      </div>
    </form>
  );
}
