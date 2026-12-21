"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImageUp, Pencil, Save, Trash2 } from "lucide-react";
import Link from "next/link";

import { Modal } from "@/components/ui/Modal";
import { confirmer, notifier } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { TAILLE_MAX_LOGO, TYPES_PARTENAIRE } from "@/lib/logos";

import {
  basculerVisibilite,
  creerPartenaire,
  deplacerPartenaire,
  modifierPartenaire,
  supprimerPartenaire,
  type EtatPartenaire,
  type SaisiePartenaire,
} from "./actions";

export type PartenaireAdmin = {
  id: string;
  nom: string;
  siteWeb: string | null;
  type: string | null;
  visible: boolean;
  logo: string;
};

/* ---------- Fenêtre ajout / modification ---------- */

export function FenetrePartenaire({ partenaire }: { partenaire?: PartenaireAdmin }) {
  const router = useRouter();
  const fermer = () => router.replace("/admin/partenaires", { scroll: false });
  const initiale: SaisiePartenaire = {
    nom: partenaire?.nom ?? "",
    siteWeb: partenaire?.siteWeb ?? "",
    type: partenaire?.type ?? "",
    visible: partenaire?.visible ?? true,
  };
  const action = partenaire ? modifierPartenaire.bind(null, partenaire.id) : creerPartenaire;
  const [etat, envoyer, enCours] = useActionState<EtatPartenaire, FormData>(action, { saisie: initiale });
  const valeurs = etat.saisie ?? initiale;
  const erreurs = etat.erreurs ?? {};

  // Aperçu du fichier choisi (avant envoi). Après un envoi refusé, le formulaire est remis à zéro
  // (champ fichier vidé) : l'aperçu, rattaché à l'état d'alors, disparaît avec lui.
  const [choix, setChoix] = useState<{ url: string; etat: EtatPartenaire } | null>(null);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  useEffect(() => () => void (choix && URL.revokeObjectURL(choix.url)), [choix]);
  const apercu = choix?.etat === etat ? choix.url : null;
  const setApercu = (url: string | null) => setChoix(url ? { url, etat } : null);
  const logoAffiche = apercu ?? partenaire?.logo ?? null;

  return (
    <Modal
      titre={partenaire ? "Modifier le partenaire" : "Ajouter un partenaire"}
      sousTitre={partenaire?.nom ?? "Logo affiché dans « Nos partenaires » sur l'accueil"}
      onFermer={fermer}
      largeur="max-w-2xl"
    >
      <form action={envoyer} key={JSON.stringify(valeurs)} className="flex flex-col gap-5" noValidate>
        {erreurs.general && (
          <p role="alert" className={styles.alerteErreur}>
            {erreurs.general}
          </p>
        )}

        {/* Logo */}
        <div className="flex flex-col gap-2">
          <span className={styles.libelle}>Logo</span>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["clair", "sombre"] as const).map((fond) => (
              <div
                key={fond}
                className={`flex h-32 items-center justify-center rounded-xl border px-6 ${
                  fond === "clair" ? "border-black/10 bg-white" : "border-black bg-[#111]"
                }`}
              >
                {logoAffiche ? (
                  // eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:) ou route du logo
                  <img src={logoAffiche} alt="" className="max-h-20 max-w-full object-contain" />
                ) : (
                  <span className={`text-[12px] ${fond === "clair" ? "text-black/30" : "text-white/30"}`}>
                    Aperçu sur fond {fond}
                  </span>
                )}
              </div>
            ))}
          </div>
          <label className="mt-1 inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-dashed border-primary/60 bg-primary/5 px-4 py-2.5 text-[12px] font-bold text-black hover:bg-primary/10">
            <ImageUp size={15} className="text-primary" />
            {partenaire ? "Remplacer le logo" : "Choisir le logo"}
            <input
              type="file"
              name="logo"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="sr-only"
              aria-invalid={erreurs.logo ? true : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setErreurFichier(null);
                if (!f) return setApercu(null);
                if (f.size > TAILLE_MAX_LOGO) {
                  setErreurFichier("Le logo dépasse 1 Mo.");
                  e.target.value = "";
                  return setApercu(null);
                }
                setApercu(URL.createObjectURL(f));
              }}
            />
          </label>
          <p className="ml-1 text-[11px] text-black/40">PNG, JPEG, WebP ou SVG · 1 Mo au plus · fond transparent de préférence.</p>
          {(erreurFichier ?? erreurs.logo) && <p className={styles.erreurChamp}>{erreurFichier ?? erreurs.logo}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="nom" className={styles.libelle}>
              Nom
            </label>
            <input
              id="nom"
              name="nom"
              defaultValue={valeurs.nom}
              required
              maxLength={80}
              aria-invalid={erreurs.nom ? true : undefined}
              className={styles.champ}
            />
            {erreurs.nom && <p className={styles.erreurChamp}>{erreurs.nom}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="type" className={styles.libelle}>
              Type (facultatif)
            </label>
            <select id="type" name="type" defaultValue={valeurs.type} className={styles.champ}>
              <option value="">—</option>
              {Object.entries(TYPES_PARTENAIRE).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="siteWeb" className={styles.libelle}>
            Site web (facultatif)
          </label>
          <input
            id="siteWeb"
            name="siteWeb"
            defaultValue={valeurs.siteWeb}
            placeholder="https://exemple.com"
            inputMode="url"
            maxLength={200}
            aria-invalid={erreurs.siteWeb ? true : undefined}
            className={styles.champ}
          />
          {erreurs.siteWeb && <p className={styles.erreurChamp}>{erreurs.siteWeb}</p>}
          <p className="ml-1 text-[11px] text-black/40">Si renseigné, le logo devient cliquable sur l&apos;accueil.</p>
        </div>

        <label className="flex items-center gap-3 text-sm font-semibold text-black/70">
          <input type="checkbox" name="visible" defaultChecked={valeurs.visible} className="h-4 w-4 accent-primary" />
          Afficher sur l&apos;accueil
        </label>

        <div className="flex justify-end gap-3 border-t border-black/5 pt-5">
          <button type="button" onClick={fermer} className={styles.boutonSecondaire}>
            Annuler
          </button>
          <button type="submit" disabled={enCours || !!erreurFichier} className={styles.boutonPrincipal}>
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

export function ActionsPartenaire({ p, premier, dernier }: { p: PartenaireAdmin; premier: boolean; dernier: boolean }) {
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
      titre: "Supprimer ce partenaire ?",
      message: `« ${p.nom} » et son logo seront supprimés définitivement.`,
      libelleConfirmer: "Supprimer",
      danger: true,
    });
    if (!ok) return;
    executer(async () => {
      const r = await supprimerPartenaire(p.id);
      if (r.erreur) throw new Error(r.erreur);
    }, ["Partenaire supprimé", p.nom]);
  }

  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={bouton} disabled={enCours || premier} onClick={() => executer(() => deplacerPartenaire(p.id, -1))} aria-label={`Monter ${p.nom}`} title="Monter">
        <ArrowUp size={16} />
      </button>
      <button type="button" className={bouton} disabled={enCours || dernier} onClick={() => executer(() => deplacerPartenaire(p.id, 1))} aria-label={`Descendre ${p.nom}`} title="Descendre">
        <ArrowDown size={16} />
      </button>
      <button
        type="button"
        className={bouton}
        disabled={enCours}
        onClick={() =>
          executer(
            () => basculerVisibilite(p.id, !p.visible),
            p.visible ? ["Partenaire masqué", `${p.nom} n'apparaît plus sur l'accueil.`] : ["Partenaire affiché", `${p.nom} apparaît sur l'accueil.`],
          )
        }
        aria-label={p.visible ? `Masquer ${p.nom}` : `Afficher ${p.nom}`}
        title={p.visible ? "Masquer de l'accueil" : "Afficher sur l'accueil"}
      >
        {p.visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
      <Link href={`/admin/partenaires?modifier=${p.id}`} scroll={false} className={bouton} aria-label={`Modifier ${p.nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <button type="button" className={`${bouton} hover:bg-red-50 hover:text-red-600`} disabled={enCours} onClick={supprimer} aria-label={`Supprimer ${p.nom}`} title="Supprimer">
        <Trash2 size={16} />
      </button>
    </div>
  );
}
