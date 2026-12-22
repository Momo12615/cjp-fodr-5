"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Camera, Eye, EyeOff, Pencil, Save, Trash2 } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";
import { initiales, LIMITES_FORMATEUR, type SaisieFormateur } from "@/lib/regles-formateurs";

import {
  basculerVisibiliteFormateur,
  creerFormateur,
  deplacerFormateur,
  modifierFormateur,
  supprimerFormateur,
  type EtatFormateur,
} from "./actions";

export type FormateurAdmin = {
  id: string;
  nom: string;
  specialite: string;
  fonction: string | null;
  bio: string | null;
  visible: boolean;
  photo: string | null;
};

/** Avatar sans photo : initiales orange sur fond noir. */
export function AvatarInitiales({ nom, className = "" }: { nom: string; className?: string }) {
  return (
    <span className={`flex items-center justify-center rounded-full border-2 border-primary bg-black font-extrabold text-primary ${className}`}>
      {initiales(nom)}
    </span>
  );
}

/* ---------- Fenêtre ajout / modification ---------- */

export function FenetreFormateur({ formateur }: { formateur?: FormateurAdmin }) {
  const router = useRouter();
  const fermer = () => router.replace("/admin/formateurs", { scroll: false });
  const initiale: SaisieFormateur = {
    nom: formateur?.nom ?? "",
    specialite: formateur?.specialite ?? "",
    fonction: formateur?.fonction ?? "",
    bio: formateur?.bio ?? "",
    visible: formateur?.visible ?? true,
  };
  const action = formateur ? modifierFormateur.bind(null, formateur.id) : creerFormateur;
  const [etat, envoyer, enCours] = useActionState<EtatFormateur, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // Aperçu de la photo choisie, rattaché à l'état d'alors : après un envoi refusé, le
  // formulaire est remis à zéro (champ fichier vidé) et l'aperçu disparaît avec lui.
  const [choix, setChoix] = useState<{ url: string; etat: EtatFormateur } | null>(null);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  const [reduction, setReduction] = useState(false);
  useEffect(() => () => void (choix && URL.revokeObjectURL(choix.url)), [choix]);
  const apercu = choix?.etat === etat ? choix.url : null;
  const [retirer, setRetirer] = useState(false);
  const [nom, setNom] = useState(valeurs.nom);
  const [bio, setBio] = useState(valeurs.bio);
  const photoAffichee = apercu ?? (retirer ? null : (formateur?.photo ?? null));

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
      titre={formateur ? "Modifier le formateur" : "Ajouter un formateur"}
      sousTitre={formateur?.nom ?? "Affiché dans « Nos formateurs » sur l'accueil"}
      onFermer={fermer}
      largeur="max-w-xl"
    >
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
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
              <AvatarInitiales nom={nom || "?"} className="h-20 w-20 text-2xl" />
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-dashed border-primary/60 bg-primary/5 px-4 py-2.5 text-[12px] font-bold text-black hover:bg-primary/10">
              <Camera size={15} className="text-primary" />
              {reduction ? "Préparation…" : formateur?.photo ? "Remplacer la photo" : "Choisir la photo"}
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
              Facultative. Sans photo, ses initiales s&apos;affichent. Réduite automatiquement avant l&apos;envoi.
            </p>
            {formateur?.photo && !apercu && (
              <label className="ml-1 flex items-center gap-2 text-[12px] font-semibold text-black/60">
                <input type="checkbox" name="retirerPhoto" checked={retirer} onChange={(e) => setRetirer(e.target.checked)} className="h-4 w-4 accent-primary" />
                Retirer la photo (initiales à la place)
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
            <input
              id="nom"
              name="nom"
              defaultValue={valeurs.nom}
              onChange={(e) => setNom(e.target.value)}
              required
              maxLength={LIMITES_FORMATEUR.nom}
              aria-invalid={erreurs.nom ? true : undefined}
              className={styles.champ}
            />
            {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="specialite" className={styles.libelle}>
              Spécialité
            </label>
            <input
              id="specialite"
              name="specialite"
              defaultValue={valeurs.specialite}
              required
              maxLength={LIMITES_FORMATEUR.specialite}
              placeholder="Développement mobile, Réseaux…"
              aria-invalid={erreurs.specialite ? true : undefined}
              className={styles.champ}
            />
            {erreurs.specialite && <p className={styles.erreurChamp}>{erreurs.specialite}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="fonction" className={styles.libelle}>
            Fonction ou organisation <span className="font-normal normal-case text-black/40">(facultative, imprimée sur l&apos;affiche)</span>
          </label>
          <input
            id="fonction"
            name="fonction"
            defaultValue={valeurs.fonction}
            maxLength={LIMITES_FORMATEUR.fonction}
            placeholder="Co-fondatrice Fata.School, Ingénieur réseaux chez…"
            aria-invalid={erreurs.fonction ? true : undefined}
            className={styles.champ}
          />
          {erreurs.fonction && <p className={styles.erreurChamp}>{erreurs.fonction}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="bio" className={styles.libelle}>
            Présentation <span className="font-normal normal-case text-black/40">(facultative)</span>
          </label>
          <textarea
            id="bio"
            name="bio"
            defaultValue={valeurs.bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={LIMITES_FORMATEUR.bio}
            placeholder="Une ou deux phrases : parcours, entreprise, ce qu'il enseigne au CJP…"
            aria-invalid={erreurs.bio ? true : undefined}
            className={`${styles.champ} resize-none`}
          />
          <p className="ml-1 text-right text-[11px] text-black/35">
            {bio.length}/{LIMITES_FORMATEUR.bio}
          </p>
          {erreurs.bio && <p className={styles.erreurChamp}>{erreurs.bio}</p>}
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

/* ---------- Actions d'une carte ---------- */

const bouton =
  "flex h-9 w-9 items-center justify-center rounded-full text-black/45 hover:bg-black/5 hover:text-black disabled:opacity-25 disabled:hover:bg-transparent";

export function ActionsFormateur({ f, premier, dernier }: { f: FormateurAdmin; premier: boolean; dernier: boolean }) {
  const [enCours, demarrer] = useTransition();

  const executer = (action: () => Promise<unknown>, succes?: [string, string?]) =>
    demarrer(async () => {
      try {
        await action();
        if (succes) notifier.succes(...succes);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });

  async function supprimer() {
    const ok = await confirmer({
      titre: "Retirer ce formateur ?",
      message: `« ${f.nom} »${f.photo ? " et sa photo" : ""} sera supprimé définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    executer(async () => {
      const r = await supprimerFormateur(f.id);
      if (r.erreur) throw new Error(r.erreur);
    }, ["Formateur retiré", f.nom]);
  }

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={bouton} disabled={enCours || premier} onClick={() => executer(() => deplacerFormateur(f.id, -1))} aria-label={`Avancer ${f.nom}`} title="Avancer">
        <ArrowUp size={16} />
      </button>
      <button type="button" className={bouton} disabled={enCours || dernier} onClick={() => executer(() => deplacerFormateur(f.id, 1))} aria-label={`Reculer ${f.nom}`} title="Reculer">
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className={bouton}
        disabled={enCours}
        onClick={() =>
          executer(
            () => basculerVisibiliteFormateur(f.id, !f.visible),
            f.visible ? ["Formateur masqué", `${f.nom} n'apparaît plus sur l'accueil.`] : ["Formateur affiché", `${f.nom} apparaît sur l'accueil.`],
          )
        }
        aria-label={f.visible ? `Masquer ${f.nom}` : `Afficher ${f.nom}`}
        title={f.visible ? "Masquer de l'accueil" : "Afficher sur l'accueil"}
      >
        {f.visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      <Link href={`/admin/formateurs?modifier=${f.id}`} scroll={false} className={bouton} aria-label={`Modifier ${f.nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <button type="button" className={`${bouton} hover:bg-red-50 hover:text-red-600`} disabled={enCours} onClick={supprimer} aria-label={`Supprimer ${f.nom}`} title="Supprimer">
        <Trash2 size={16} />
      </button>
    </div>
  );
}
