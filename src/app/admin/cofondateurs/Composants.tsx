"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Camera, Eye, EyeOff, Pencil, Save, Trash2 } from "lucide-react";

import { AvatarInitiales } from "@/app/admin/formateurs/Composants";
import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";
import { LIMITES_COFONDATEUR, type SaisieCoFondateur } from "@/lib/regles-cofondateurs";

import {
  basculerVisibiliteCoFondateur,
  creerCoFondateur,
  deplacerCoFondateur,
  modifierCoFondateur,
  supprimerCoFondateur,
  type EtatCoFondateur,
} from "./actions";

export type CoFondateurAdmin = {
  id: string;
  nom: string;
  role: string;
  parcours: string | null;
  bio: string | null;
  visible: boolean;
  photo: string | null;
};

/* ---------- Fenêtre ajout / modification ---------- */

export function FenetreCoFondateur({ fiche }: { fiche?: CoFondateurAdmin }) {
  const router = useRouter();
  const fermer = () => router.replace("/admin/cofondateurs", { scroll: false });
  const initiale: SaisieCoFondateur = {
    nom: fiche?.nom ?? "",
    role: fiche?.role ?? "",
    parcours: fiche?.parcours ?? "",
    bio: fiche?.bio ?? "",
    visible: fiche?.visible ?? true,
  };
  const action = fiche ? modifierCoFondateur.bind(null, fiche.id) : creerCoFondateur;
  const [etat, envoyer, enCours] = useActionState<EtatCoFondateur, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // Aperçu de la photo choisie, rattaché à l'état d'alors : après un envoi refusé, le
  // formulaire est remis à zéro (champ fichier vidé) et l'aperçu disparaît avec lui.
  const [choix, setChoix] = useState<{ url: string; etat: EtatCoFondateur } | null>(null);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  const [reduction, setReduction] = useState(false);
  useEffect(() => () => void (choix && URL.revokeObjectURL(choix.url)), [choix]);
  const apercu = choix?.etat === etat ? choix.url : null;
  const [retirer, setRetirer] = useState(false);
  const [nom, setNom] = useState(valeurs.nom);
  const [bio, setBio] = useState(valeurs.bio);
  const photoAffichee = apercu ?? (retirer ? null : (fiche?.photo ?? null));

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
      titre={fiche ? "Modifier le co-fondateur" : "Ajouter un co-fondateur"}
      sousTitre={fiche?.nom ?? "Affiché dans « Nos co-fondateurs » sur l'accueil"}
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
              {reduction ? "Préparation…" : fiche?.photo ? "Remplacer la photo" : "Choisir la photo"}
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
            {fiche?.photo && !apercu && (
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
              maxLength={LIMITES_COFONDATEUR.nom}
              aria-invalid={erreurs.nom ? true : undefined}
              className={styles.champ}
            />
            {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="role" className={styles.libelle}>
              Rôle
            </label>
            <input
              id="role"
              name="role"
              defaultValue={valeurs.role}
              required
              maxLength={LIMITES_COFONDATEUR.role}
              placeholder="Co-fondateur, Premier président…"
              aria-invalid={erreurs.role ? true : undefined}
              className={styles.champ}
            />
            {erreurs.role && <p className={styles.erreurChamp}>{erreurs.role}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="parcours" className={styles.libelle}>
            Aujourd&apos;hui <span className="font-normal normal-case text-black/40">(facultatif)</span>
          </label>
          <input
            id="parcours"
            name="parcours"
            defaultValue={valeurs.parcours}
            maxLength={LIMITES_COFONDATEUR.parcours}
            placeholder="Ingénieur logiciel chez…, Fondateur de…"
            aria-invalid={erreurs.parcours ? true : undefined}
            className={styles.champ}
          />
          {erreurs.parcours && <p className={styles.erreurChamp}>{erreurs.parcours}</p>}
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
            maxLength={LIMITES_COFONDATEUR.bio}
            placeholder="Une ou deux phrases : comment le club est né, ce qu'il y a apporté…"
            aria-invalid={erreurs.bio ? true : undefined}
            className={`${styles.champ} resize-none`}
          />
          <p className="ml-1 text-right text-[11px] text-black/35">
            {bio.length}/{LIMITES_COFONDATEUR.bio}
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

export function ActionsCoFondateur({ f, premier, dernier }: { f: CoFondateurAdmin; premier: boolean; dernier: boolean }) {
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
      titre: "Retirer ce co-fondateur ?",
      message: `« ${f.nom} »${f.photo ? " et sa photo" : ""} sera supprimé définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    executer(async () => {
      const r = await supprimerCoFondateur(f.id);
      if (r.erreur) throw new Error(r.erreur);
    }, ["Co-fondateur retiré", f.nom]);
  }

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={bouton} disabled={enCours || premier} onClick={() => executer(() => deplacerCoFondateur(f.id, -1))} aria-label={`Avancer ${f.nom}`} title="Avancer">
        <ArrowUp size={16} />
      </button>
      <button type="button" className={bouton} disabled={enCours || dernier} onClick={() => executer(() => deplacerCoFondateur(f.id, 1))} aria-label={`Reculer ${f.nom}`} title="Reculer">
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className={bouton}
        disabled={enCours}
        onClick={() =>
          executer(
            () => basculerVisibiliteCoFondateur(f.id, !f.visible),
            f.visible ? ["Co-fondateur masqué", `${f.nom} n'apparaît plus sur l'accueil.`] : ["Co-fondateur affiché", `${f.nom} apparaît sur l'accueil.`],
          )
        }
        aria-label={f.visible ? `Masquer ${f.nom}` : `Afficher ${f.nom}`}
        title={f.visible ? "Masquer de l'accueil" : "Afficher sur l'accueil"}
      >
        {f.visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      <Link href={`/admin/cofondateurs?modifier=${f.id}`} scroll={false} className={bouton} aria-label={`Modifier ${f.nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <button type="button" className={`${bouton} hover:bg-red-50 hover:text-red-600`} disabled={enCours} onClick={supprimer} aria-label={`Supprimer ${f.nom}`} title="Supprimer">
        <Trash2 size={16} />
      </button>
    </div>
  );
}
