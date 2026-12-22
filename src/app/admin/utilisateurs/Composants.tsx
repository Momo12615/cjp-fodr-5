"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Clock, Copy, MailCheck, MailX, Power, RotateCw, Send, ShieldCheck, X } from "lucide-react";

import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { DUREE_INVITATION_TEXTE, ROLES_ADMIN, type RoleAdmin } from "@/lib/invitations";

import {
  annulerInvitation,
  basculerCompte,
  changerRole,
  inviter,
  renvoyerInvitation,
  type EtatInvitation,
  type ResultatEnvoi,
} from "./actions";

const BOUTON_CONTOUR =
  "inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-[12px] font-bold text-black/70 hover:border-primary hover:text-black disabled:opacity-40";

function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]!.toUpperCase())
    .join("");
}

/* ---------- Résultat d'un envoi : confirmation, ou lien à transmettre soi-même ---------- */

function ResultatInvitation({ r, onFermer }: { r: ResultatEnvoi; onFermer: () => void }) {
  const [copie, setCopie] = useState(false);
  async function copier() {
    try {
      await navigator.clipboard.writeText(r.lien);
      setCopie(true);
      setTimeout(() => setCopie(false), 1800);
    } catch {
      notifier.erreur("Copie impossible", "Sélectionnez le lien et copiez-le à la main.");
    }
  }
  return (
    <div
      role="status"
      className={`mt-3 rounded-xl border px-4 py-3 text-sm ${r.envoye ? "border-green-200 bg-green-50 text-green-800" : "border-orange-200 bg-orange-50 text-orange-900"}`}
    >
      <div className="flex items-start gap-3">
        {r.envoye ? <MailCheck size={18} className="mt-0.5 shrink-0" /> : <MailX size={18} className="mt-0.5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="font-bold">{r.envoye ? `Invitation envoyée à ${r.email}` : `L'e-mail n'est pas parti (${r.email})`}</p>
          <p className="mt-0.5 text-[13px] opacity-80">
            {r.envoye
              ? `Le lien est valable ${DUREE_INVITATION_TEXTE}. Pensez à vérifier les spams si la personne ne le voit pas.`
              : `${r.erreurEnvoi ?? ""} L'invitation est créée : transmettez ce lien vous-même (WhatsApp…). Il ne sera plus affiché ensuite.`}
          </p>
          {!r.envoye && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="max-w-full truncate rounded-lg bg-white/70 px-2 py-1 text-[12px]">{r.lien}</code>
              <button type="button" onClick={copier} className={BOUTON_CONTOUR}>
                {copie ? <Check size={14} /> : <Copy size={14} />} {copie ? "Copié" : "Copier le lien"}
              </button>
            </div>
          )}
        </div>
        <button type="button" onClick={onFermer} aria-label="Fermer" className="rounded-full p-1 opacity-60 hover:opacity-100">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

/* ---------- Nouvelle invitation ---------- */

export function FormulaireInvitation() {
  const [etat, envoyer, enCours] = useActionState<EtatInvitation, FormData>(inviter, {});
  const [masque, setMasque] = useState<EtatInvitation | null>(null);
  const erreurs = etat.erreurs ?? {};
  const s = etat.saisie;

  return (
    <form action={envoyer} key={etat.resultat ? "envoye" : JSON.stringify(s)} className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4" noValidate>
      <p className="flex items-center gap-2 text-[13px] font-extrabold text-black">
        <Send size={15} className="text-primary" /> Inviter un membre
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1.3fr_0.9fr]">
        <div className="flex flex-col gap-1">
          <input name="nom" defaultValue={s?.nom} maxLength={80} required placeholder="Nom complet" aria-label="Nom complet" aria-invalid={erreurs.nom ? true : undefined} className={styles.champ} />
          {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
        </div>
        <div className="flex flex-col gap-1">
          <input
            name="email"
            type="email"
            defaultValue={s?.email}
            maxLength={160}
            required
            placeholder="adresse@gmail.com"
            aria-label="Adresse e-mail"
            aria-invalid={erreurs.email ? true : undefined}
            className={styles.champ}
          />
          {erreurs.email && <p className={styles.erreurChamp}>{erreurs.email}</p>}
        </div>
        <div className="flex flex-col gap-1">
          <select name="role" defaultValue={s?.role ?? "ADMIN"} aria-label="Rôle" className={styles.champ}>
            {(Object.keys(ROLES_ADMIN) as RoleAdmin[]).map((r) => (
              <option key={r} value={r}>
                {ROLES_ADMIN[r].nom}
              </option>
            ))}
          </select>
          {erreurs.role && <p className={styles.erreurChamp}>{erreurs.role}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-black/45">
          Admin : {ROLES_ADMIN.ADMIN.detail.toLowerCase()}. Super-admin : {ROLES_ADMIN.SUPER_ADMIN.detail.toLowerCase()}. Lien valable{" "}
          {DUREE_INVITATION_TEXTE}.
        </p>
        <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
          <Send size={15} /> {enCours ? "Envoi…" : "Envoyer l'invitation"}
        </button>
      </div>
      {erreurs.general && (
        <p role="alert" className={`${styles.alerteErreur} mt-3`}>
          {erreurs.general}
        </p>
      )}
      {etat.resultat && masque !== etat && <ResultatInvitation r={etat.resultat} onFermer={() => setMasque(etat)} />}
    </form>
  );
}

/* ---------- Invitation en cours ---------- */

export type InvitationAdmin = {
  id: string;
  nom: string;
  email: string;
  role: string;
  statut: "en_attente" | "expiree";
  expire: string;
  envois: number;
  dernierEnvoi: string;
  invitePar: string | null;
};

export function CarteInvitation({ i }: { i: InvitationAdmin }) {
  const [enCours, demarrer] = useTransition();
  const [resultat, setResultat] = useState<ResultatEnvoi | null>(null);

  function renvoyer() {
    demarrer(async () => {
      try {
        const r = await renvoyerInvitation(i.id);
        if (r.erreur) notifier.erreur("Renvoi impossible", r.erreur);
        else if (r.resultat) {
          setResultat(r.resultat);
          if (r.resultat.envoye) notifier.succes("Invitation renvoyée", `${i.email} · nouveau lien valable ${DUREE_INVITATION_TEXTE}`);
        }
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  async function annuler() {
    const ok = await confirmer({
      titre: "Annuler cette invitation ?",
      message: `Le lien envoyé à ${i.email} ne fonctionnera plus.`,
      libelleConfirmer: "Annuler l'invitation",
      danger: true,
    });
    if (!ok) return;
    demarrer(async () => {
      try {
        await annulerInvitation(i.id);
        notifier.info("Invitation annulée", i.email);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <li className="rounded-2xl border border-dashed border-black/15 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-extrabold text-black">{i.nom}</p>
          <p className="truncate text-[13px] text-black/55">{i.email}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={`${styles.pastille} ${styles.pastilleOrange}`}>{i.role}</span>
          <span className={`${styles.pastille} ${i.statut === "expiree" ? styles.pastilleNeutre : styles.pastilleSucces}`}>
            <Clock size={11} /> {i.statut === "expiree" ? "Expirée" : "En attente"}
          </span>
        </div>
      </div>
      <p className="mt-2 text-[12px] text-black/45">
        {i.statut === "expiree" ? "A expiré" : "Expire"} le {i.expire} · envoyée {i.envois} fois, dernière le {i.dernierEnvoi}
        {i.invitePar && ` · par ${i.invitePar}`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={renvoyer} disabled={enCours} className={BOUTON_CONTOUR}>
          <RotateCw size={14} /> {enCours ? "Envoi…" : "Renvoyer"}
        </button>
        <button
          type="button"
          onClick={annuler}
          disabled={enCours}
          className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-2 text-[12px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-40"
        >
          <X size={14} /> Annuler
        </button>
      </div>
      {resultat && <ResultatInvitation r={resultat} onFermer={() => setResultat(null)} />}
    </li>
  );
}

/* ---------- Compte existant ---------- */

export type CompteAdmin = {
  id: string;
  nom: string;
  email: string;
  role: RoleAdmin;
  actif: boolean;
  moi: boolean;
  derniereConnexion: string | null;
  creeLe: string;
};

export function CarteCompte({ c }: { c: CompteAdmin }) {
  const [enCours, demarrer] = useTransition();

  async function basculer() {
    if (c.actif) {
      const ok = await confirmer({
        titre: "Désactiver ce compte ?",
        message: `${c.nom} est déconnecté tout de suite et ne peut plus se connecter. Vous pourrez le réactiver.`,
        libelleConfirmer: "Désactiver",
        danger: true,
      });
      if (!ok) return;
    }
    demarrer(async () => {
      try {
        const r = await basculerCompte(c.id, !c.actif);
        if (r.erreur) notifier.erreur("Opération refusée", r.erreur);
        else if (c.actif) notifier.info("Compte désactivé", c.nom);
        else notifier.succes("Compte réactivé", c.nom);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  function role(nouveau: string) {
    demarrer(async () => {
      try {
        const r = await changerRole(c.id, nouveau);
        if (r.erreur) notifier.erreur("Opération refusée", r.erreur);
        else notifier.succes("Rôle modifié", `${c.nom} : ${ROLES_ADMIN[nouveau as RoleAdmin].nom}`);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <li
      className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 shadow-sm ${
        c.actif ? "border-black/5" : "border-dashed border-black/15 opacity-60"
      }`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-[14px] font-extrabold text-primary">
        {initiales(c.nom) || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-extrabold text-black">
          <span className="truncate">{c.nom}</span>
          {c.moi && <span className={`${styles.pastille} ${styles.pastilleNeutre}`}>Vous</span>}
          {!c.actif && <span className={`${styles.pastille} ${styles.pastilleNeutre}`}>Désactivé</span>}
        </p>
        <p className="truncate text-[13px] text-black/55">{c.email}</p>
        <p className="mt-0.5 text-[12px] text-black/40">
          {c.derniereConnexion ? `Dernière connexion le ${c.derniereConnexion}` : "Jamais connecté"} · compte créé le {c.creeLe}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {c.moi ? (
          <span className={`${styles.pastille} ${styles.pastilleOrange}`}>
            <ShieldCheck size={11} /> {ROLES_ADMIN[c.role].nom}
          </span>
        ) : (
          <>
            <select
              value={c.role}
              onChange={(e) => role(e.target.value)}
              disabled={enCours}
              aria-label={`Rôle de ${c.nom}`}
              className="rounded-full border border-black/10 bg-white px-3 py-2 text-[12px] font-bold text-black/70 outline-none hover:border-primary focus:border-primary disabled:opacity-40"
            >
              {(Object.keys(ROLES_ADMIN) as RoleAdmin[]).map((r) => (
                <option key={r} value={r}>
                  {ROLES_ADMIN[r].nom}
                </option>
              ))}
            </select>
            <button type="button" onClick={basculer} disabled={enCours} className={BOUTON_CONTOUR}>
              <Power size={14} /> {c.actif ? "Désactiver" : "Réactiver"}
            </button>
          </>
        )}
      </div>
    </li>
  );
}
