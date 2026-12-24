"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Link2 } from "lucide-react";

import { CarteLien, type LienAffiche } from "@/components/admin/CarteLien";
import { Modal } from "@/components/ui/Modal";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";

import { basculerLienPaneliste, creerLienPaneliste, supprimerLienPaneliste, type EtatLienPaneliste } from "./actions";

/** Liens par lesquels les panélistes remplissent eux-mêmes leur fiche. */
export function FenetreLiensPanelistes({ liens, forum, lienCree }: { liens: LienAffiche[]; forum: { code: string; panels: string[] }; lienCree: boolean }) {
  const router = useRouter();
  const [etat, envoyer, enCours] = useActionState<EtatLienPaneliste, FormData>(creerLienPaneliste, {});

  return (
    <Modal
      titre={`Liens pour les panélistes · ${forum.code}`}
      sousTitre="La personne remplit sa fiche ; vous la validez ensuite"
      onFermer={() => router.replace(`/admin/panelistes?edition=${encodeURIComponent(forum.code)}`, { scroll: false })}
      largeur="max-w-3xl"
    >
      <div className="flex flex-col gap-6">
        <form action={envoyer} className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4" noValidate>
          <input type="hidden" name="evenement" value={forum.code} />
          <p className="text-[13px] font-extrabold text-black">Nouveau lien</p>
          <div className="mt-3 grid gap-3 md:grid-cols-[1.3fr_1.3fr_0.9fr]">
            <input name="libelle" maxLength={80} required placeholder="Nom du lien (ex. Invités panel IA)" className={styles.champ} aria-label="Nom du lien" />
            <select name="panel" defaultValue="" className={styles.champ} aria-label="Panel">
              <option value="">Panel au choix de la personne</option>
              {forum.panels.map((p) => (
                <option key={p} value={p}>
                  {p}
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
            <NotificationDepuisUrl titre="Lien créé" message="Copiez-le ou partagez-le sur WhatsApp ci-dessous." parametres={["lienCree"]} />
          )}
        </form>

        {liens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-black/45">Aucun lien pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {liens.map((l) => (
              <CarteLien key={l.id} l={l} basculer={basculerLienPaneliste} supprimer={supprimerLienPaneliste} />
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
