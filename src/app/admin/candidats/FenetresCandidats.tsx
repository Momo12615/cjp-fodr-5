"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Download, Eye, Link2, Power, QrCode, Trash2, UserPlus } from "lucide-react";

import { ChampsCandidat, type ChoixFormation } from "@/components/inscription/ChampsCandidat";
import { IconeWhatsapp } from "@/components/inscription/IconeWhatsapp";
import { Modal } from "@/components/ui/Modal";
import { confirmer, NotificationDepuisUrl, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { SAISIE_VIDE } from "@/lib/candidats";

import { basculerLien, creerLien, inscrireCandidat, supprimerLien, type EtatInscriptionAdmin, type EtatLien } from "./actions";

function useFermer() {
  const router = useRouter();
  return () => router.replace("/admin/candidats", { scroll: false });
}

/* ---------- Inscrire un candidat ---------- */

export function FenetreInscription({ formations, parDefaut }: { formations: ChoixFormation[]; parDefaut?: string }) {
  const fermer = useFermer();
  const initiale = { ...SAISIE_VIDE, formationId: parDefaut ?? "" };
  const [etat, envoyer, enCours] = useActionState<EtatInscriptionAdmin, FormData>(inscrireCandidat, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  return (
    <Modal titre="Inscrire un candidat" sousTitre="Inscription validée immédiatement" onFermer={fermer} largeur="max-w-2xl">
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-6" noValidate>
        {erreurs.general && (
          <p role="alert" className={styles.alerteErreur}>
            {erreurs.general}
          </p>
        )}
        <ChampsCandidat valeurs={valeurs} erreurs={erreurs} formations={formations} />
        <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
          <button type="button" onClick={fermer} className={styles.boutonSecondaire}>
            Annuler
          </button>
          <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
            <UserPlus size={15} /> {enCours ? "Inscription…" : "Inscrire"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Liens d'inscription ---------- */

export type LienAffiche = {
  id: string;
  libelle: string;
  url: string;
  formation: string | null;
  etat: "actif" | "desactive" | "expire";
  expire: string | null;
  visites: number;
  inscriptions: number;
  message: string;
  qrSvg: string;
};

const ETATS = {
  actif: { texte: "Actif", classe: styles.pastilleSucces },
  desactive: { texte: "Désactivé", classe: styles.pastilleNeutre },
  expire: { texte: "Expiré", classe: styles.pastilleOrange },
};

function CarteLien({ l }: { l: LienAffiche }) {
  const [copie, setCopie] = useState<"lien" | "message" | null>(null);
  const [qr, setQr] = useState(false);
  const [enCours, demarrer] = useTransition();
  const e = ETATS[l.etat];

  async function copier(quoi: "lien" | "message") {
    await navigator.clipboard.writeText(quoi === "lien" ? l.url : l.message);
    setCopie(quoi);
    setTimeout(() => setCopie(null), 1800);
  }

  function telechargerQr() {
    const a = document.createElement("a");
    a.href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(l.qrSvg)}`;
    a.download = `inscription-${l.libelle.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.svg`;
    a.click();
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
            {l.formation ?? "Toutes les formations ouvertes"}
            {l.expire && ` · jusqu'au ${l.expire}`}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-black/50">
          <span className="inline-flex items-center gap-1" title="Visites du formulaire">
            <Eye size={14} /> {l.visites}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-black" title="Inscriptions arrivées par ce lien">
            <UserPlus size={14} className="text-primary" /> {l.inscriptions}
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
        <button type="button" onClick={() => copier("message")} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-[12px] font-bold text-black/70 hover:border-primary hover:text-black">
          {copie === "message" ? <Check size={14} /> : <Copy size={14} />} {copie === "message" ? "Copié !" : "Copier le message"}
        </button>
        <button type="button" onClick={() => setQr(!qr)} aria-expanded={qr} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-2 text-[12px] font-bold text-black/70 hover:border-primary hover:text-black">
          <QrCode size={14} /> QR code
        </button>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            disabled={enCours || l.etat === "expire"}
            onClick={() =>
              demarrer(async () => {
                const activer = l.etat !== "actif";
                try {
                  await basculerLien(l.id, activer);
                  if (activer) notifier.succes("Lien réactivé", l.libelle);
                  else notifier.info("Lien désactivé", `${l.libelle} : le formulaire n'est plus accessible.`);
                } catch {
                  notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
                }
              })
            }
            title={l.etat === "actif" ? "Désactiver" : "Réactiver"}
            aria-label={l.etat === "actif" ? `Désactiver ${l.libelle}` : `Réactiver ${l.libelle}`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-black/40 hover:bg-black/5 hover:text-black disabled:opacity-30"
          >
            <Power size={16} />
          </button>
          <button
            type="button"
            disabled={enCours}
            onClick={async () => {
              const ok = await confirmer({
                titre: "Supprimer ce lien ?",
                message: `« ${l.libelle} » ne fonctionnera plus. Les inscriptions déjà reçues restent.`,
                libelleConfirmer: "Supprimer",
                danger: true,
              });
              if (!ok) return;
              demarrer(async () => {
                try {
                  await supprimerLien(l.id);
                  notifier.succes("Lien supprimé", l.libelle);
                } catch {
                  notifier.erreur("La suppression a échoué", "Vérifiez la connexion et réessayez.");
                }
              });
            }}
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
            <p>À imprimer sur une affiche : le QR code ouvre directement le formulaire.</p>
            <button type="button" onClick={telechargerQr} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline">
              <Download size={14} /> Télécharger (SVG)
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export function FenetreLiens({
  liens,
  formations,
  lienCree,
  urlGenerale,
}: {
  liens: LienAffiche[];
  formations: ChoixFormation[];
  lienCree: boolean;
  urlGenerale: string;
}) {
  const fermer = useFermer();
  const [etat, envoyer, enCours] = useActionState<EtatLien, FormData>(creerLien, {});

  return (
    <Modal titre="Liens d'inscription" sousTitre="À partager dans les groupes WhatsApp, sur Facebook…" onFermer={fermer} largeur="max-w-3xl">
      <div className="flex flex-col gap-6">
        <form action={envoyer} className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4" noValidate>
          <p className="text-[13px] font-extrabold text-black">Nouveau lien</p>
          <div className="mt-3 grid gap-3 md:grid-cols-[1.3fr_1.3fr_0.9fr]">
            <input name="libelle" maxLength={80} required placeholder="Nom du lien (ex. Groupe WhatsApp L3 Info)" className={styles.champ} aria-label="Nom du lien" />
            <select name="formationId" defaultValue="" className={styles.champ} aria-label="Formation">
              <option value="">Toutes les formations ouvertes</option>
              {formations.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.titre}
                  {f.evenement && ` (${f.evenement})`}
                </option>
              ))}
            </select>
            <input name="expireLe" type="date" className={styles.champ} aria-label="Expire le (facultatif)" title="Expire le (facultatif)" />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-black/45">Date facultative : après ce jour, le lien ne fonctionne plus.</p>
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
            <NotificationDepuisUrl
              titre="Lien créé"
              message="Copiez-le ou partagez-le sur WhatsApp ci-dessous."
              parametres={["lienCree"]}
            />
          )}
        </form>

        {liens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">
            Aucun lien pour l&apos;instant. Le formulaire reste aussi accessible sans lien : <code className="text-[12px]">{urlGenerale}</code>
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {liens.map((l) => (
              <CarteLien key={l.id} l={l} />
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
