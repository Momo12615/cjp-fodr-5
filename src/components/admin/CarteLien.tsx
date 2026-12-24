"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Download, Eye, Link2, Power, QrCode, Trash2, UserPlus } from "lucide-react";

import { IconeWhatsapp } from "@/components/inscription/IconeWhatsapp";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";

export type LienAffiche = {
  id: string;
  libelle: string;
  url: string;
  /** Ce que le lien ouvre, ex. « Toutes les formations ouvertes » */
  cible: string;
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

/** Lien d'inscription (candidats ou panélistes) : copie, WhatsApp, QR code, activation, suppression. */
export function CarteLien({
  l,
  basculer,
  supprimer,
}: {
  l: LienAffiche;
  basculer: (id: string, actif: boolean) => Promise<void>;
  supprimer: (id: string) => Promise<void>;
}) {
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
            {l.cible}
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
                  await basculer(l.id, activer);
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
                  await supprimer(l.id);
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
