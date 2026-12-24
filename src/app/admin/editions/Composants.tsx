"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { MonitorCheck, Plus, Save, X } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { LIMITES_EDITION, type Edition } from "@/lib/regles-editions";

import { creerEdition, mettreEditionEnCours, modifierEdition, type EtatEdition } from "./actions";

type ChampTexte = Exclude<keyof Edition, "panels">;

/** Création (`id` absent) ou modification d'une édition. */
export function FenetreEdition({ id, initiale, codeVerrouille = false }: { id?: string; initiale: Edition; codeVerrouille?: boolean }) {
  const router = useRouter();
  const fermer = () => router.replace("/admin/editions", { scroll: false });
  const [etat, envoyer, enCours] = useActionState<EtatEdition, FormData>(id ? modifierEdition.bind(null, id) : creerEdition, {});
  const valeurs: Edition = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};
  // Lignes des panels : gardées ici, elles survivent à un envoi refusé.
  const [panels, setPanels] = useState(() => {
    const lignes = initiale.panels.map((p, i) => ({ cle: i, ancien: p, texte: p }));
    return lignes.length ? lignes : [{ cle: 0, ancien: "", texte: "" }];
  });

  const champ = (nom: ChampTexte, libelle: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, aide?: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={nom} className={styles.libelle}>
        {libelle}
      </label>
      <input
        id={nom}
        name={nom}
        defaultValue={valeurs[nom]}
        maxLength={nom === "debut" || nom === "fin" ? undefined : LIMITES_EDITION[nom]}
        aria-invalid={erreurs[nom] ? true : undefined}
        aria-describedby={erreurs[nom] ? `${nom}-erreur` : undefined}
        className={styles.champ}
        {...props}
      />
      {aide && !erreurs[nom] && <p className="ml-1 text-[11px] text-black/40">{aide}</p>}
      {erreurs[nom] && (
        <p id={`${nom}-erreur`} className={styles.erreurChamp}>
          {erreurs[nom]}
        </p>
      )}
    </div>
  );

  return (
    <Modal
      titre={id ? `Modifier ${initiale.code}` : "Nouvelle édition"}
      sousTitre={id ? initiale.nom : "Elle reste invisible du public tant qu'elle n'est pas mise en cours"}
      onFermer={fermer}
      largeur="max-w-2xl"
    >
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
        {erreurs.general && (
          <p role="alert" className={styles.alerteErreur}>
            {erreurs.general}
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          {champ(
            "code",
            "Code",
            { required: true, placeholder: "FODR-6", readOnly: codeVerrouille },
            codeVerrouille ? "Déjà utilisé (formations, panélistes, comité ou certificats) : il ne change plus." : undefined,
          )}
          {champ("edition", "Édition", { required: true, placeholder: "6ème édition" })}
        </div>
        {champ("nom", "Nom du forum", { required: true })}
        {champ("theme", "Thème", { required: true, placeholder: "Ex. IA – Développement durable" }, "Imprimé sur les affiches.")}
        {champ("sousTheme", "Sous-thème (facultatif)")}
        <div className="grid gap-5 sm:grid-cols-3">
          {champ("debut", "Premier jour", { type: "date", required: true })}
          {champ("fin", "Dernier jour", { type: "date", required: true })}
          {champ("lieu", "Lieu", { required: true })}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={`${styles.libelle} mb-2`}>Panels (facultatif)</legend>
          {panels.map((p, i) => (
            <div key={p.cle} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-center text-[12px] font-bold text-primary">{i + 1}</span>
              <input type="hidden" name="panelAncien" value={p.ancien} />
              <input
                name="panel"
                value={p.texte}
                maxLength={LIMITES_EDITION.panel}
                onChange={(e) => setPanels(panels.map((x) => (x.cle === p.cle ? { ...x, texte: e.target.value } : x)))}
                placeholder="Intitulé du panel"
                aria-label={`Panel ${i + 1}`}
                className={styles.champ}
              />
              <button
                type="button"
                onClick={() => setPanels(panels.filter((x) => x.cle !== p.cle))}
                aria-label={`Retirer le panel ${i + 1}`}
                title="Retirer"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black/40 hover:bg-red-50 hover:text-red-600"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {erreurs.panels && <p className={styles.erreurChamp}>{erreurs.panels}</p>}
          {panels.length < LIMITES_EDITION.panels && (
            <button
              type="button"
              onClick={() => setPanels([...panels, { cle: Math.max(-1, ...panels.map((x) => x.cle)) + 1, ancien: "", texte: "" }])}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-primary/60 px-4 py-2 text-[12px] font-bold text-black hover:bg-primary/10"
            >
              <Plus size={14} className="text-primary" /> Ajouter un panel
            </button>
          )}
          {id && <p className="ml-1 text-[11px] text-black/40">Un panel renommé l&apos;est aussi sur les fiches et les liens des panélistes.</p>}
        </fieldset>

        <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
          <button type="button" onClick={fermer} className={styles.boutonSecondaire}>
            Annuler
          </button>
          <button type="submit" disabled={enCours} className={styles.boutonPrincipal}>
            <Save size={15} /> {enCours ? "Envoi…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function BoutonMettreEnCours({ id, code, codeActuel }: { id: string; code: string; codeActuel: string }) {
  const [enCours, demarrer] = useTransition();
  async function cliquer() {
    const ok = await confirmer({
      titre: `Afficher ${code} sur le site ?`,
      message: `${code} remplace ${codeActuel} sur l'accueil (panélistes et comité compris), les inscriptions et les affiches. Rien n'est supprimé, et vous pouvez revenir en arrière.`,
      libelleConfirmer: "Mettre en cours",
    });
    if (!ok) return;
    demarrer(async () => {
      try {
        const r = await mettreEditionEnCours(id);
        if (r.erreur) notifier.erreur("Changement impossible", r.erreur);
        else notifier.succes(`${code} est l'édition en cours`);
      } catch {
        notifier.erreur("L'opération a échoué", "Vérifiez la connexion et réessayez.");
      }
    });
  }
  return (
    <button
      type="button"
      onClick={cliquer}
      disabled={enCours}
      className="inline-flex items-center gap-1.5 rounded-full bg-black px-4 py-2 text-[12px] font-bold text-white hover:bg-primary hover:text-black disabled:opacity-50"
    >
      <MonitorCheck size={14} /> {enCours ? "Changement…" : "Mettre en cours"}
    </button>
  );
}
