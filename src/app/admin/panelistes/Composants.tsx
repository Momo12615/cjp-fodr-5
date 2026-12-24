"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Camera, Check, Eye, EyeOff, Pencil, Save, Trash2 } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";
import { LIMITES_PANELISTE, type SaisiePaneliste } from "@/lib/regles-panelistes";

import { AvatarInitiales } from "../formateurs/Composants";

import {
  basculerVisibilitePaneliste,
  creerPaneliste,
  deplacerPaneliste,
  modifierPaneliste,
  supprimerPaneliste,
  type EtatPaneliste,
} from "./actions";

export type PanelisteAdmin = {
  id: string;
  nom: string;
  panel: string;
  evenement: string;
  moderateur: boolean;
  telephone: string;
  email: string;
  /** Reçue par un lien, pas encore acceptée */
  aValider: boolean;
  fonction: string | null;
  bio: string | null;
  visible: boolean;
  photo: string | null;
};

/* ---------- Fenêtre ajout / modification ---------- */

export function FenetrePaneliste({ paneliste, forum }: { paneliste?: PanelisteAdmin; forum: { code: string; panels: string[] } }) {
  const { panels } = forum;
  const router = useRouter();
  const fermer = () => router.replace(`/admin/panelistes?edition=${encodeURIComponent(forum.code)}`, { scroll: false });
  const initiale: SaisiePaneliste = {
    nom: paneliste?.nom ?? "",
    panel: paneliste?.panel ?? "",
    moderateur: paneliste?.moderateur ?? false,
    fonction: paneliste?.fonction ?? "",
    bio: paneliste?.bio ?? "",
    telephone: paneliste?.telephone ?? "",
    email: paneliste?.email ?? "",
    visible: paneliste?.visible ?? true,
  };
  // Panel enregistré mais retiré du programme : il reste proposé.
  const choixPanels = paneliste && !panels.includes(paneliste.panel) ? [...panels, paneliste.panel] : panels;
  const action = paneliste ? modifierPaneliste.bind(null, paneliste.id) : creerPaneliste;
  const [etat, envoyer, enCours] = useActionState<EtatPaneliste, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // Aperçu de la photo choisie, rattaché à l'état d'alors : après un envoi refusé, le
  // formulaire est remis à zéro (champ fichier vidé) et l'aperçu disparaît avec lui.
  const [choix, setChoix] = useState<{ url: string; etat: EtatPaneliste } | null>(null);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  const [reduction, setReduction] = useState(false);
  useEffect(() => () => void (choix && URL.revokeObjectURL(choix.url)), [choix]);
  const apercu = choix?.etat === etat ? choix.url : null;
  const [retirer, setRetirer] = useState(false);
  const [nom, setNom] = useState(valeurs.nom);
  const [bio, setBio] = useState(valeurs.bio);
  const photoAffichee = apercu ?? (retirer ? null : (paneliste?.photo ?? null));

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
      titre={paneliste ? "Modifier le panéliste" : "Ajouter un panéliste"}
      sousTitre={paneliste?.nom ?? `Panéliste du ${forum.code}`}
      onFermer={fermer}
      largeur="max-w-xl"
    >
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="evenement" value={forum.code} />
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
              {reduction ? "Préparation…" : paneliste?.photo ? "Remplacer la photo" : "Choisir la photo"}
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
            {paneliste?.photo && !apercu && (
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
              maxLength={LIMITES_PANELISTE.nom}
              aria-invalid={erreurs.nom ? true : undefined}
              className={styles.champ}
            />
            {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="fonction" className={styles.libelle}>
              Fonction <span className="font-normal normal-case text-black/40">(facultative)</span>
            </label>
            <input
              id="fonction"
              name="fonction"
              defaultValue={valeurs.fonction}
              maxLength={LIMITES_PANELISTE.fonction}
              placeholder="Directrice, entreprise ou institution…"
              aria-invalid={erreurs.fonction ? true : undefined}
              className={styles.champ}
            />
            {erreurs.fonction && <p className={styles.erreurChamp}>{erreurs.fonction}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="panel" className={styles.libelle}>
            Panel
          </label>
          <select id="panel" name="panel" defaultValue={valeurs.panel} required aria-invalid={erreurs.panel ? true : undefined} className={styles.champ}>
            <option value="" disabled>
              Choisir un panel…
            </option>
            {choixPanels.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {erreurs.panel && <p className={styles.erreurChamp}>{erreurs.panel}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {(["telephone", "email"] as const).map((c) => (
            <div key={c} className="flex flex-col gap-2">
              <label htmlFor={c} className={styles.libelle}>
                {c === "telephone" ? "Téléphone" : "E-mail"} <span className="font-normal normal-case text-black/40">(facultatif, non publié)</span>
              </label>
              <input
                id={c}
                name={c}
                type={c === "telephone" ? "tel" : "email"}
                defaultValue={valeurs[c]}
                maxLength={c === "telephone" ? 30 : LIMITES_PANELISTE.email}
                aria-invalid={erreurs[c] ? true : undefined}
                className={styles.champ}
              />
              {erreurs[c] && <p className={styles.erreurChamp}>{erreurs[c]}</p>}
            </div>
          ))}
        </div>

        <label className="flex items-center gap-3 text-sm font-semibold text-black/70">
          <input type="checkbox" name="moderateur" defaultChecked={valeurs.moderateur} className="h-4 w-4 accent-primary" />
          Modère ce panel
        </label>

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
            maxLength={LIMITES_PANELISTE.bio}
            placeholder="Une ou deux phrases : parcours, entreprise, domaine d'expertise…"
            aria-invalid={erreurs.bio ? true : undefined}
            className={`${styles.champ} resize-none`}
          />
          <p className="ml-1 text-right text-[11px] text-black/35">
            {bio.length}/{LIMITES_PANELISTE.bio}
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

export function ActionsPaneliste({ f, premier, dernier }: { f: PanelisteAdmin; premier: boolean; dernier: boolean }) {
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
      titre: "Retirer ce panéliste ?",
      message: `« ${f.nom} »${f.photo ? " et sa photo" : ""} sera supprimé définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    executer(async () => {
      const r = await supprimerPaneliste(f.id);
      if (r.erreur) throw new Error(r.erreur);
    }, ["Panéliste retiré", f.nom]);
  }

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={bouton} disabled={enCours || premier} onClick={() => executer(() => deplacerPaneliste(f.id, -1))} aria-label={`Avancer ${f.nom}`} title="Avancer">
        <ArrowUp size={16} />
      </button>
      <button type="button" className={bouton} disabled={enCours || dernier} onClick={() => executer(() => deplacerPaneliste(f.id, 1))} aria-label={`Reculer ${f.nom}`} title="Reculer">
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className={bouton}
        disabled={enCours}
        onClick={() =>
          executer(
            () => basculerVisibilitePaneliste(f.id, !f.visible),
            f.aValider
              ? ["Panéliste validé", `${f.nom} apparaît sur l'accueil.`]
              : f.visible ? ["Panéliste masqué", `${f.nom} n'apparaît plus sur l'accueil.`] : ["Panéliste affiché", `${f.nom} apparaît sur l'accueil.`],
          )
        }
        aria-label={f.aValider ? `Valider ${f.nom}` : f.visible ? `Masquer ${f.nom}` : `Afficher ${f.nom}`}
        title={f.aValider ? "Valider et afficher sur l'accueil" : f.visible ? "Masquer de l'accueil" : "Afficher sur l'accueil"}
      >
        {f.aValider ? <Check size={18} className="text-green-600" /> : f.visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      <Link href={`/admin/panelistes?edition=${encodeURIComponent(f.evenement)}&modifier=${f.id}`} scroll={false} className={bouton} aria-label={`Modifier ${f.nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <button type="button" className={`${bouton} hover:bg-red-50 hover:text-red-600`} disabled={enCours} onClick={supprimer} aria-label={`Supprimer ${f.nom}`} title="Supprimer">
        <Trash2 size={16} />
      </button>
    </div>
  );
}
