"use client";

import { useActionState, useEffect, useState } from "react";
import { Camera, CheckCircle2, Send, UserRound } from "lucide-react";

import { CHAMP_PIEGE } from "@/app/inscription/piege";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_PHOTO } from "@/lib/photos";
import { reduirePhoto } from "@/lib/reduirePhoto";
import { LIMITES_PANELISTE, type SaisiePaneliste } from "@/lib/regles-panelistes";

import { envoyerFichePaneliste, type EtatFichePaneliste } from "./actions";

const VIDE: SaisiePaneliste = { nom: "", panel: "", fonction: "", bio: "", telephone: "", email: "", moderateur: false, visible: false };

type ChampTexte = "nom" | "fonction" | "telephone" | "email";

export function FormulairePaneliste({ code, panels, panelImpose }: { code: string; panels: string[]; panelImpose: string | null }) {
  // La photo réduite est gardée ici et jointe à l'envoi : elle survit à un formulaire refusé.
  const [photo, setPhoto] = useState<{ fichier: File; url: string } | null>(null);
  const [erreurPhoto, setErreurPhoto] = useState<string | null>(null);
  const [reduction, setReduction] = useState(false);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const [etat, envoyer, enCours] = useActionState<EtatFichePaneliste, FormData>(async (precedent, formData) => {
    if (photo) formData.set("photo", photo.fichier);
    try {
      return await envoyerFichePaneliste(code, precedent, formData);
    } catch {
      const saisie = Object.fromEntries(Object.keys(VIDE).map((c) => [c, String(formData.get(c) ?? "")]));
      return { erreurs: { general: "L'envoi a échoué. Vérifiez la connexion et réessayez." }, saisie: { ...VIDE, ...saisie, moderateur: false, visible: false } };
    }
  }, {});
  const valeurs = etat.saisie ?? VIDE;
  const erreurs = etat.erreurs ?? {};

  if (etat.envoyee) {
    return (
      <div role="status" className="flex flex-col items-center text-center">
        <CheckCircle2 className="text-green-600" size={56} strokeWidth={1.6} />
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.3em] text-green-700">Fiche reçue</p>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-black md:text-3xl">Merci, {etat.envoyee.nom} !</h2>
        <p className="mt-4 text-sm text-black/60">Votre fiche pour le panel</p>
        <p className="mt-1 text-lg font-bold italic text-black">« {etat.envoyee.panel} »</p>
        <p className="mt-4 max-w-md text-sm text-black/60">
          a bien été envoyée. Elle sera publiée après validation par les organisateurs, qui vous contacteront si besoin.
        </p>
      </div>
    );
  }

  async function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const champ = e.target;
    const f = champ.files?.[0];
    if (!f) return;
    setErreurPhoto(null);
    setReduction(true);
    try {
      const fichier = await reduirePhoto(f);
      if (fichier.size > TAILLE_MAX_PHOTO) throw new Error("taille");
      setPhoto({ fichier, url: URL.createObjectURL(fichier) });
    } catch {
      setErreurPhoto("Cette photo n'a pas pu être lue. Essayez une photo JPEG ou PNG.");
    } finally {
      champ.value = "";
      setReduction(false);
    }
  }

  const champ = (nom: ChampTexte, libelle: string, props: React.InputHTMLAttributes<HTMLInputElement>, precision?: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={nom} className={styles.libelle}>
        {libelle} {precision && <span className="font-normal normal-case text-black/40">({precision})</span>}
      </label>
      <input
        id={nom}
        name={nom}
        defaultValue={valeurs[nom]}
        aria-invalid={erreurs[nom] ? true : undefined}
        aria-describedby={erreurs[nom] ? `${nom}-erreur` : undefined}
        className={styles.champ}
        {...props}
      />
      {erreurs[nom] && (
        <p id={`${nom}-erreur`} className={styles.erreurChamp}>
          {erreurs[nom]}
        </p>
      )}
    </div>
  );

  return (
    <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-6" noValidate>
      {erreurs.general && (
        <p role="alert" className={styles.alerteErreur}>
          {erreurs.general}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-5">
        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-[#f5f5f5]">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:)
            <img src={photo.url} alt="Votre photo" className="h-full w-full object-cover" />
          ) : (
            <UserRound size={44} className="text-black/20" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-dashed border-primary/60 bg-primary/5 px-4 py-2.5 text-[12px] font-bold text-black focus-within:ring-2 focus-within:ring-primary hover:bg-primary/10">
            <Camera size={15} className="text-primary" />
            {reduction ? "Préparation…" : photo ? "Changer la photo" : "Ajouter votre photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={choisir} />
          </label>
          <p className="ml-1 max-w-[18rem] text-[11px] text-black/40">Conseillée : visage bien visible. Elle sert au site et à votre affiche.</p>
          {(erreurPhoto ?? erreurs.photo) && <p className={styles.erreurChamp}>{erreurPhoto ?? erreurs.photo}</p>}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {champ("nom", "Nom complet", { required: true, maxLength: LIMITES_PANELISTE.nom, autoComplete: "name" })}
        {champ("fonction", "Fonction", { maxLength: LIMITES_PANELISTE.fonction, placeholder: "Directrice, entreprise…" }, "facultative")}
        {champ("telephone", "Téléphone", { type: "tel", required: true, maxLength: 30, autoComplete: "tel", placeholder: "620 12 34 56" })}
        {champ("email", "E-mail", { type: "email", maxLength: LIMITES_PANELISTE.email, autoComplete: "email" }, "facultatif")}
      </div>

      {!panelImpose && (
        <div className="flex flex-col gap-2">
          <label htmlFor="panel" className={styles.libelle}>
            Panel
          </label>
          <select id="panel" name="panel" defaultValue={valeurs.panel} required aria-invalid={erreurs.panel ? true : undefined} className={styles.champ}>
            <option value="" disabled>
              Choisir un panel…
            </option>
            {panels.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {erreurs.panel && <p className={styles.erreurChamp}>{erreurs.panel}</p>}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="bio" className={styles.libelle}>
          Présentation <span className="font-normal normal-case text-black/40">(facultative, {LIMITES_PANELISTE.bio} caractères au plus)</span>
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          defaultValue={valeurs.bio}
          maxLength={LIMITES_PANELISTE.bio}
          placeholder="Une ou deux phrases : parcours, domaine d'expertise…"
          aria-invalid={erreurs.bio ? true : undefined}
          className={`${styles.champ} resize-none`}
        />
        {erreurs.bio && <p className={styles.erreurChamp}>{erreurs.bio}</p>}
      </div>

      {/* Piège à robots : hors écran, ignoré par les lecteurs d'écran et le clavier. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={CHAMP_PIEGE}>Ne pas remplir</label>
        <input id={CHAMP_PIEGE} name={CHAMP_PIEGE} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="flex flex-col gap-3 border-t border-black/5 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-sm text-[12px] text-black/45">
          Après validation, votre nom, votre fonction, votre présentation et votre photo seront publiés sur le site et les affiches du
          forum. Votre téléphone et votre e-mail ne le sont jamais.
        </p>
        <button
          type="submit"
          disabled={enCours || reduction}
          className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-7 py-3 text-[12px] font-black uppercase tracking-[0.2em] disabled:opacity-60"
        >
          <Send size={15} /> {enCours ? "Envoi…" : "Envoyer ma fiche"}
        </button>
      </div>
    </form>
  );
}
