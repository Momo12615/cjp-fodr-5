"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Camera, Copy, Eye, EyeOff, Pencil, Save, Trash2 } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { PictoComite } from "@/components/comite/PictoComite";
import { iconePoste, ORDRE_POLES, POLES_COMITE, type PoleComite } from "@/lib/organigramme";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";

import {
  basculerVisibiliteMembre,
  creerMembre,
  deplacerMembre,
  modifierMembre,
  reprendreComite,
  supprimerMembre,
  type EtatMembre,
  type SaisieMembre,
} from "./actions";

export type MembreAdmin = { id: string; nom: string; poste: string; pole: PoleComite; evenement: string; visible: boolean; photo: string | null };

/* ---------- Fenêtre ajout / modification ---------- */

export function FenetreMembre({ membre, evenement }: { membre?: MembreAdmin; evenement: string }) {
  const router = useRouter();
  const fermer = () => router.replace(`/admin/comite?edition=${encodeURIComponent(evenement)}`, { scroll: false });
  const initiale: SaisieMembre = {
    nom: membre?.nom ?? "",
    poste: membre?.poste ?? "",
    pole: membre?.pole ?? "",
    visible: membre?.visible ?? true,
  };
  const action = membre ? modifierMembre.bind(null, membre.id) : creerMembre;
  const [etat, envoyer, enCours] = useActionState<EtatMembre, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // Aperçu de la photo choisie, rattaché à l'état d'alors : après un envoi refusé, le
  // formulaire est remis à zéro (champ fichier vidé) et l'aperçu disparaît avec lui.
  const [choix, setChoix] = useState<{ url: string; etat: EtatMembre } | null>(null);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  const [reduction, setReduction] = useState(false);
  useEffect(() => () => void (choix && URL.revokeObjectURL(choix.url)), [choix]);
  const apercu = choix?.etat === etat ? choix.url : null;
  const [retirer, setRetirer] = useState(false);
  const [poste, setPoste] = useState(valeurs.poste);
  const [pole, setPole] = useState(valeurs.pole);
  const photoAffichee = apercu ?? (retirer ? null : (membre?.photo ?? null));
  const picto = iconePoste(poste, (pole || "AUTRE") as PoleComite);

  async function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const champ = e.target;
    const f = champ.files?.[0];
    setErreurFichier(null);
    if (!f) return setChoix(null);
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) {
      setErreurFichier("Choisissez une photo (JPEG, PNG ou WebP).");
      champ.value = "";
      return setChoix(null);
    }
    setReduction(true);
    try {
      const reduite = await reduirePhoto(f);
      if (reduite.size > TAILLE_MAX_PHOTO) throw new Error("taille");
      // Le fichier réduit remplace l'original dans le champ : c'est lui qui part avec le formulaire.
      const dt = new DataTransfer();
      dt.items.add(reduite);
      champ.files = dt.files;
      setChoix({ url: URL.createObjectURL(reduite), etat });
    } catch {
      setErreurFichier("Cette photo n'a pas pu être lue. Essayez une photo JPEG ou PNG.");
      champ.value = "";
      setChoix(null);
    } finally {
      setReduction(false);
    }
  }

  return (
    <Modal
      titre={membre ? "Modifier le membre" : "Ajouter un membre du comité"}
      sousTitre={membre?.nom ?? `Comité d'organisation du ${evenement}`}
      onFermer={fermer}
      largeur="max-w-xl"
    >
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="evenement" value={evenement} />
        {erreurs.general && (
          <p role="alert" className={styles.alerteErreur}>
            {erreurs.general}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-5">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-[#f5f5f5]">
            {photoAffichee ? (
              // eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:) ou route de la photo
              <img src={photoAffichee} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary bg-black">
                <PictoComite icone={picto} className="h-9 w-9 text-primary" />
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-dashed border-primary/60 bg-primary/5 px-4 py-2.5 text-[12px] font-bold text-black hover:bg-primary/10">
              <Camera size={15} className="text-primary" />
              {reduction ? "Préparation…" : membre ? "Remplacer la photo" : "Choisir la photo"}
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                className="sr-only"
                aria-invalid={erreurs.photo ? true : undefined}
                onChange={choisir}
              />
            </label>
            <p className="ml-1 max-w-[17rem] text-[11px] text-black/40">
              Facultative. Sans photo, un pictogramme est choisi d&apos;après le poste (couronne, livre…). Réduite
              automatiquement avant l&apos;envoi.
            </p>
            {membre?.photo && !apercu && (
              <label className="ml-1 flex items-center gap-2 text-[12px] font-semibold text-black/60">
                <input type="checkbox" name="retirerPhoto" checked={retirer} onChange={(e) => setRetirer(e.target.checked)} className="h-4 w-4 accent-primary" />
                Retirer la photo (pictogramme à la place)
              </label>
            )}
            {(erreurFichier ?? erreurs.photo) && <p className={styles.erreurChamp}>{erreurFichier ?? erreurs.photo}</p>}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="nom" className={styles.libelle}>
              Nom complet
            </label>
            <input id="nom" name="nom" defaultValue={valeurs.nom} required maxLength={80} aria-invalid={erreurs.nom ? true : undefined} className={styles.champ} />
            {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="poste" className={styles.libelle}>
              Poste
            </label>
            <input
              id="poste"
              name="poste"
              defaultValue={valeurs.poste}
              onChange={(e) => setPoste(e.target.value)}
              required
              maxLength={60}
              placeholder="Président, Trésorière…"
              aria-invalid={erreurs.poste ? true : undefined}
              className={styles.champ}
            />
            {erreurs.poste && <p className={styles.erreurChamp}>{erreurs.poste}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="pole" className={styles.libelle}>
            Pôle (étage de l&apos;organigramme)
          </label>
          <select
            id="pole"
            name="pole"
            defaultValue={valeurs.pole}
            onChange={(e) => setPole(e.target.value)}
            required
            aria-invalid={erreurs.pole ? true : undefined}
            className={styles.champ}
          >
            <option value="" disabled>
              Choisir…
            </option>
            {ORDRE_POLES.map((p, i) => (
              <option key={p} value={p}>
                {i + 1}. {POLES_COMITE[p]}
              </option>
            ))}
          </select>
          {erreurs.pole && <p className={styles.erreurChamp}>{erreurs.pole}</p>}
        </div>

        <label className="flex items-center gap-3 text-sm font-semibold text-black/70">
          <input type="checkbox" name="visible" defaultChecked={valeurs.visible} className="h-4 w-4 accent-primary" />
          Afficher sur l&apos;accueil
        </label>

        <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
          <button type="button" onClick={fermer} className={styles.boutonSecondaire}>
            Annuler
          </button>
          <button type="submit" disabled={enCours || reduction || !!erreurFichier} className={styles.boutonPrincipal}>
            <Save size={15} /> {enCours ? "Envoi…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Comité vide : reprendre celui d'une autre édition. */
export function BoutonReprendreComite({ depuis, vers, nombre }: { depuis: string; vers: string; nombre: number }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      className={styles.boutonSecondaire}
      onClick={() =>
        demarrer(async () => {
          try {
            const r = await reprendreComite(depuis, vers);
            if (r.erreur) notifier.erreur("Reprise impossible", r.erreur);
            else notifier.succes("Comité repris", `Modifiez les fiches du ${vers} : celles du ${depuis} ne changent pas.`);
          } catch {
            notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
          }
        })
      }
    >
      <Copy size={15} /> {enCours ? "Reprise…" : `Reprendre le comité du ${depuis} (${nombre})`}
    </button>
  );
}

/* ---------- Actions d'une carte ---------- */

const bouton =
  "flex h-9 w-9 items-center justify-center rounded-full text-black/45 hover:bg-black/5 hover:text-black disabled:opacity-25 disabled:hover:bg-transparent";

export function ActionsMembre({ m, premier, dernier }: { m: MembreAdmin; premier: boolean; dernier: boolean }) {
  const [enCours, demarrer] = useTransition();

  const executer = (f: () => Promise<unknown>, succes?: [string, string?]) =>
    demarrer(async () => {
      try {
        await f();
        if (succes) notifier.succes(...succes);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });

  async function supprimer() {
    const ok = await confirmer({
      titre: "Retirer ce membre ?",
      message: `« ${m.nom} »${m.photo ? " et sa photo" : ""} sera supprimé définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    executer(async () => {
      const r = await supprimerMembre(m.id);
      if (r.erreur) throw new Error(r.erreur);
    }, ["Membre retiré", m.nom]);
  }

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={bouton} disabled={enCours || premier} onClick={() => executer(() => deplacerMembre(m.id, -1))} aria-label={`Monter ${m.nom}`} title="Monter">
        <ArrowUp size={16} />
      </button>
      <button type="button" className={bouton} disabled={enCours || dernier} onClick={() => executer(() => deplacerMembre(m.id, 1))} aria-label={`Descendre ${m.nom}`} title="Descendre">
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className={bouton}
        disabled={enCours}
        onClick={() =>
          executer(
            () => basculerVisibiliteMembre(m.id, !m.visible),
            m.visible ? ["Membre masqué", `${m.nom} n'apparaît plus sur l'accueil.`] : ["Membre affiché", `${m.nom} apparaît sur l'accueil.`],
          )
        }
        aria-label={m.visible ? `Masquer ${m.nom}` : `Afficher ${m.nom}`}
        title={m.visible ? "Masquer de l'accueil" : "Afficher sur l'accueil"}
      >
        {m.visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      <Link href={`/admin/comite?edition=${encodeURIComponent(m.evenement)}&modifier=${m.id}`} scroll={false} className={bouton} aria-label={`Modifier ${m.nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <button type="button" className={`${bouton} hover:bg-red-50 hover:text-red-600`} disabled={enCours} onClick={supprimer} aria-label={`Supprimer ${m.nom}`} title="Supprimer">
        <Trash2 size={16} />
      </button>
    </div>
  );
}
