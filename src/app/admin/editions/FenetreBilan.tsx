"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { ImagePlus, Save, X } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";
import { LIMITES_BILAN, PHOTOS_BILAN_MAX, type SaisieBilan } from "@/lib/regles-parcours";

import { ajouterPhotoEdition, enregistrerBilan, retirerPhotoEdition, type EtatBilan } from "./actions";

/** Bilan d'une édition : ce que « Notre parcours » montre en plus du thème et des chiffres comptés seuls. */
export function FenetreBilan({ id, code, initiale, photos }: { id: string; code: string; initiale: SaisieBilan; photos: string[] }) {
  const router = useRouter();
  const fermer = () => router.replace("/admin/editions", { scroll: false });
  const [etat, envoyer, enCours] = useActionState<EtatBilan, FormData>(enregistrerBilan.bind(null, id), {});
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};
  const [photoEnCours, demarrer] = useTransition();
  const [erreurPhoto, setErreurPhoto] = useState<string | null>(null);

  function ajouter(e: React.ChangeEvent<HTMLInputElement>) {
    const champ = e.target;
    const f = champ.files?.[0];
    if (!f) return;
    setErreurPhoto(null);
    demarrer(async () => {
      try {
        const reduite = await reduirePhoto(f).catch(() => null);
        if (!reduite || reduite.size > TAILLE_MAX_PHOTO) return setErreurPhoto("Cette photo n'a pas pu être lue. Essayez une photo JPEG ou PNG.");
        const donnees = new FormData();
        donnees.set("photo", reduite);
        const r = await ajouterPhotoEdition(id, donnees);
        if (r.erreur) setErreurPhoto(r.erreur);
        else notifier.succes("Photo ajoutée");
      } catch {
        setErreurPhoto("L'envoi a échoué. Vérifiez la connexion et réessayez.");
      } finally {
        champ.value = "";
      }
    });
  }

  const retirer = (photoId: string) =>
    demarrer(async () => {
      try {
        await retirerPhotoEdition(photoId);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });

  const champ = (nom: keyof SaisieBilan, libelle: string, props: React.InputHTMLAttributes<HTMLInputElement>, aide?: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={nom} className={styles.libelle}>
        {libelle}
      </label>
      <input id={nom} name={nom} defaultValue={valeurs[nom]} aria-invalid={erreurs[nom] ? true : undefined} className={styles.champ} {...props} />
      {erreurs[nom] ? <p className={styles.erreurChamp}>{erreurs[nom]}</p> : aide && <p className="ml-1 text-[11px] text-black/40">{aide}</p>}
    </div>
  );

  return (
    <Modal titre={`Bilan du ${code}`} sousTitre="Affiché dans « Notre parcours » sur l'accueil, après le dernier jour" onFermer={fermer} largeur="max-w-2xl">
      <div className="flex flex-col gap-6">
        <section>
          <p className={styles.libelle}>Photos (facultatif, {PHOTOS_BILAN_MAX} au plus)</p>
          <ul className="mt-3 grid grid-cols-3 gap-3">
            {photos.map((p) => (
              <li key={p} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element -- servie par /api/editions/photos/[id], déjà réduite */}
                <img src={`/api/editions/photos/${p}`} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  disabled={photoEnCours}
                  onClick={() => retirer(p)}
                  aria-label="Retirer la photo"
                  title="Retirer"
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600 disabled:opacity-50"
                >
                  <X size={15} />
                </button>
              </li>
            ))}
            {photos.length < PHOTOS_BILAN_MAX && (
              <li>
                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/60 bg-primary/5 text-center text-[12px] font-bold text-black focus-within:ring-2 focus-within:ring-primary hover:bg-primary/10">
                  <ImagePlus size={20} className="text-primary" />
                  {photoEnCours ? "Patientez…" : "Ajouter une photo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" disabled={photoEnCours} onChange={ajouter} />
                </label>
              </li>
            )}
          </ul>
          <p className="ml-1 mt-2 text-[11px] text-black/40">La première s&apos;affiche en grand. Chaque photo est enregistrée tout de suite.</p>
          {erreurPhoto && <p className={`${styles.erreurChamp} mt-1`}>{erreurPhoto}</p>}
        </section>

        <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
          {erreurs.general && (
            <p role="alert" className={styles.alerteErreur}>
              {erreurs.general}
            </p>
          )}
          {champ("participants", "Nombre de participants (facultatif)", { inputMode: "numeric", maxLength: 6 }, "Vide : le nombre d'inscrits aux formations est affiché.")}
          {champ("citation", "Citation marquante (facultatif)", { maxLength: LIMITES_BILAN.citation })}
          {champ("citationAuteur", "Auteur de la citation", { maxLength: LIMITES_BILAN.citationAuteur, placeholder: "Nom, organisation" })}
          <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
            <button type="button" onClick={fermer} className={styles.boutonSecondaire}>
              Fermer
            </button>
            <button type="submit" disabled={enCours || photoEnCours} className={styles.boutonPrincipal}>
              <Save size={15} /> {enCours ? "Envoi…" : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
