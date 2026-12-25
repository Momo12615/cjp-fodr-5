"use client";

import { useActionState } from "react";
import { Mail, MailCheck } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { DUREE_REINITIALISATION_TEXTE } from "@/lib/reinitialisation";

import { demanderReinitialisation, type EtatDemande } from "./actions";

export function FormulaireDemande() {
  const [etat, envoyer, enCours] = useActionState<EtatDemande, FormData>(demanderReinitialisation, {});

  if (etat.envoye) {
    return (
      <div role="status" className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
          <MailCheck size={24} />
        </span>
        <p className="mt-4 font-extrabold text-black">Regardez votre boîte e-mail</p>
        <p className="mt-2 text-sm leading-relaxed text-black/55">
          Si un compte actif existe pour <strong className="break-all text-black">{etat.email}</strong>, un lien vient de lui être envoyé. Il
          est valable {DUREE_REINITIALISATION_TEXTE}. Pensez à vérifier les spams.
        </p>
        <p className="mt-4 text-[12px] text-black/45">Rien reçu après quelques minutes ? Contactez un super-admin.</p>
      </div>
    );
  }

  return (
    <form action={envoyer} className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm md:p-10" noValidate>
      <p className="mb-6 text-sm leading-relaxed text-black/55">
        Écrivez l&apos;adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.
      </p>
      <div className="space-y-2">
        <label htmlFor="email" className={styles.libelle}>
          Adresse e-mail
        </label>
        <div className="group relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 transition-colors group-focus-within:text-primary">
            <Mail size={18} />
          </span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={160}
            defaultValue={etat.email}
            placeholder="votre e-mail"
            aria-invalid={etat.erreur ? true : undefined}
            className={`${styles.champ} ${styles.champAvecIcone}`}
          />
        </div>
      </div>
      {etat.erreur && (
        <p role="alert" className={`${styles.erreurChamp} mt-2`}>
          {etat.erreur}
        </p>
      )}
      <button type="submit" disabled={enCours} className="btn-primary mt-6 w-full rounded-full py-3.5 text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
        {enCours ? "Envoi…" : "Recevoir le lien"}
      </button>
    </form>
  );
}
