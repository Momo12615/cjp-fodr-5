"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Link2, UserPlus } from "lucide-react";

import { CarteLien, type LienAffiche } from "@/components/admin/CarteLien";
import { ChampsCandidat, type ChoixFormation } from "@/components/inscription/ChampsCandidat";
import { Modal } from "@/components/ui/Modal";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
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
              <CarteLien key={l.id} l={l} basculer={basculerLien} supprimer={supprimerLien} />
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
