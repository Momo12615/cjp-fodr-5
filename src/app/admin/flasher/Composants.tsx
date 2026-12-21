"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Download, Eye, Link2, Power, QrCode, Trash2 } from "lucide-react";

import { IconeWhatsapp } from "@/components/inscription/IconeWhatsapp";
import { confirmer, NotificationDepuisUrl, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { MODELES_AFFICHE, ROLES_AFFICHE, type ModeleAffiche, type RoleAffiche } from "@/lib/affiche";

import { basculerLienFlasher, creerLienFlasher, supprimerLienFlasher, type EtatLienFlasher } from "./actions";

/* ---------- Nouveau lien ---------- */

export function FormulaireLienFlasher({ lienCree }: { lienCree: boolean }) {
  const [etat, envoyer, enCours] = useActionState<EtatLienFlasher, FormData>(creerLienFlasher, {});
  return (
    <form action={envoyer} className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4" noValidate>
      <p className="text-[13px] font-extrabold text-black">Nouveau lien</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_0.9fr]">
        <input name="libelle" maxLength={80} required placeholder="Nom du lien (ex. Panélistes FODR-5)" className={styles.champ} aria-label="Nom du lien" />
        <select name="role" defaultValue="" className={styles.champ} aria-label="Rôle sur l'affiche">
          <option value="">Rôle au choix de la personne</option>
          {(Object.keys(ROLES_AFFICHE) as RoleAffiche[]).map((r) => (
            <option key={r} value={r}>
              Réservé : {ROLES_AFFICHE[r].famille}
            </option>
          ))}
        </select>
        <select name="modele" defaultValue="" className={styles.champ} aria-label="Modèle d'affiche">
          <option value="">Modèle au choix de la personne</option>
          {(Object.keys(MODELES_AFFICHE) as ModeleAffiche[]).map((m) => (
            <option key={m} value={m}>
              Modèle : {MODELES_AFFICHE[m].nom}
            </option>
          ))}
        </select>
        <input name="expireLe" type="date" className={styles.champ} aria-label="Expire le (facultatif)" title="Expire le (facultatif)" />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-black/45">Rôle ou modèle imposé : la personne ne peut pas en choisir un autre. Date facultative.</p>
        <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
          <Link2 size={15} /> {enCours ? "Création…" : "Générer le lien"}
        </button>
      </div>
      {etat.erreur && (
        <p role="alert" className={`${styles.alerteErreur} mt-3`}>
          {etat.erreur}
        </p>
      )}
      {lienCree && !etat.erreur && (
        <NotificationDepuisUrl titre="Lien créé" message="Copiez-le ou partagez-le sur WhatsApp ci-dessous." parametres={["lienCree"]} />
      )}
    </form>
  );
}

/* ---------- Carte d'un lien ---------- */

export type LienFlasherAdmin = {
  id: string;
  libelle: string;
  url: string;
  role: string | null;
  modele: string | null;
  etat: "actif" | "desactive" | "expire";
  expire: string | null;
  visites: number;
  telechargements: number;
  message: string;
  qrSvg: string;
};

const ETATS = {
  actif: { texte: "Actif", classe: styles.pastilleSucces },
  desactive: { texte: "Désactivé", classe: styles.pastilleNeutre },
  expire: { texte: "Expiré", classe: styles.pastilleOrange },
};

const BOUTON_CONTOUR =
  "inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-[12px] font-bold text-black/70 hover:border-primary hover:text-black";

export function CarteLienFlasher({ l }: { l: LienFlasherAdmin }) {
  const [copie, setCopie] = useState<"lien" | "message" | null>(null);
  const [qr, setQr] = useState(false);
  const [enCours, demarrer] = useTransition();
  const e = ETATS[l.etat];

  async function copier(quoi: "lien" | "message") {
    try {
      await navigator.clipboard.writeText(quoi === "lien" ? l.url : l.message);
      setCopie(quoi);
      setTimeout(() => setCopie(null), 1800);
    } catch {
      notifier.erreur("Copie impossible", "Sélectionnez le lien et copiez-le à la main.");
    }
  }

  function telechargerQr() {
    const a = document.createElement("a");
    a.href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(l.qrSvg)}`;
    a.download = `affiche-${l.libelle.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.svg`;
    a.click();
  }

  function basculer() {
    demarrer(async () => {
      const activer = l.etat !== "actif";
      try {
        await basculerLienFlasher(l.id, activer);
        if (activer) notifier.succes("Lien réactivé", l.libelle);
        else notifier.info("Lien désactivé", `${l.libelle} : la page de l'affiche n'est plus accessible.`);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  async function supprimer() {
    const ok = await confirmer({
      titre: "Supprimer ce lien ?",
      message: `« ${l.libelle} » ne fonctionnera plus. Les affiches déjà téléchargées ne sont pas concernées.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    demarrer(async () => {
      try {
        await supprimerLienFlasher(l.id);
        notifier.succes("Lien supprimé", l.libelle);
      } catch {
        notifier.erreur("La suppression a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }

  return (
    <li className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-bold text-black">
            {l.libelle}
            <span className={`${styles.pastille} ${e.classe}`}>{e.texte}</span>
          </p>
          <p className="mt-0.5 text-[12px] text-black/45">
            {l.role ? `Réservé : ${l.role}` : "Rôle au choix"} · {l.modele ? `Modèle ${l.modele}` : "Modèle au choix"}
            {l.expire && ` · jusqu'au ${l.expire}`}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-black/50">
          <span className="inline-flex items-center gap-1" title="Visites de la page">
            <Eye size={14} /> {l.visites}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-black" title="Affiches téléchargées ou partagées">
            <Download size={14} className="text-primary" /> {l.telechargements}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-xl bg-black/[0.03] px-3 py-2">
        <Link2 size={14} className="shrink-0 text-black/30" />
        <code className="min-w-0 flex-1 truncate text-[12px] text-black/70">{l.url}</code>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => copier("lien")} className="inline-flex items-center gap-1.5 rounded-full bg-black px-3.5 py-2 text-[12px] font-bold text-white hover:bg-primary hover:text-black">
          {copie === "lien" ? <Check size={14} /> : <Copy size={14} />} {copie === "lien" ? "Copié !" : "Copier le lien"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(l.message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 text-[12px] font-bold text-white hover:brightness-95"
        >
          <IconeWhatsapp className="h-3.5 w-3.5" /> WhatsApp
        </a>
        <button type="button" onClick={() => copier("message")} className={BOUTON_CONTOUR}>
          {copie === "message" ? <Check size={14} /> : <Copy size={14} />} {copie === "message" ? "Copié !" : "Copier le message"}
        </button>
        <button type="button" onClick={() => setQr(!qr)} aria-expanded={qr} className={BOUTON_CONTOUR}>
          <QrCode size={14} /> QR code
        </button>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            disabled={enCours || l.etat === "expire"}
            onClick={basculer}
            title={l.etat === "actif" ? "Désactiver" : "Réactiver"}
            aria-label={l.etat === "actif" ? `Désactiver ${l.libelle}` : `Réactiver ${l.libelle}`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-black/40 hover:bg-black/5 hover:text-black disabled:opacity-30"
          >
            <Power size={16} />
          </button>
          <button
            type="button"
            disabled={enCours}
            onClick={supprimer}
            title="Supprimer"
            aria-label={`Supprimer ${l.libelle}`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-black/40 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} />
          </button>
        </span>
      </div>

      {qr && (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-black/5 p-4 sm:flex-row">
          {/* SVG produit par le serveur (bibliothèque qrcode) à partir de l'adresse du lien */}
          <div className="h-36 w-36 shrink-0 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: l.qrSvg }} />
          <div className="text-sm text-black/60">
            <p>À imprimer sur un kakémono ou un flyer : le QR code ouvre directement la création d&apos;affiche.</p>
            <button type="button" onClick={telechargerQr} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline">
              <Download size={14} /> Télécharger (SVG)
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
