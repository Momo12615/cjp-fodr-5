"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Download, ImagePlus, LoaderCircle, Move, Share2, ZoomIn, ZoomOut } from "lucide-react";

import { styles } from "@/components/ui/styles";
import {
  AFFICHE,
  dansZonePhoto,
  LIMITES_AFFICHE,
  libellesRole,
  MODELE_AFFICHE_PAR_DEFAUT,
  MODELES_AFFICHE,
  nomFichierAffiche,
  placerPhoto,
  ZOOM_MAX,
  ZOOM_MIN,
  zonePhoto,
  type ModeleAffiche,
  type Recadrage,
  type RoleAffiche,
} from "@/lib/affiche";

import {
  chargerRessourcesAffiche,
  dessinerAffiche,
  type DonneesAffiche,
  type EvenementAffiche,
  type ImageAffiche,
  type RessourcesAffiche,
} from "./dessinerAffiche";

export type PartenaireAffiche = { nom: string; logo: string; largeur: number; hauteur: number };

type Photo = ImageAffiche & { image: ImageBitmap };

/** Côté le plus long gardé pour la photo : assez pour l'affiche, léger en mémoire sur téléphone. */
const COTE_MAX_PHOTO = 1600;

async function lirePhoto(fichier: File): Promise<Photo> {
  const brute = await createImageBitmap(fichier);
  const echelle = Math.min(1, COTE_MAX_PHOTO / Math.max(brute.width, brute.height));
  if (echelle === 1) return { image: brute, largeur: brute.width, hauteur: brute.height };
  const reduite = await createImageBitmap(brute, {
    resizeWidth: Math.round(brute.width * echelle),
    resizeHeight: Math.round(brute.height * echelle),
    resizeQuality: "high",
  });
  brute.close();
  return { image: reduite, largeur: reduite.width, hauteur: reduite.height };
}

const sansAbonnement = () => () => {};

let partageMemorise: boolean | undefined;
/** Partage de fichiers disponible (téléphones surtout) : bouton « Partager ». */
function partageDeFichiers(): boolean {
  if (partageMemorise === undefined) {
    try {
      const essai = new File([new Uint8Array(1)], "affiche.png", { type: "image/png" });
      partageMemorise = typeof navigator.canShare === "function" && navigator.canShare({ files: [essai] });
    } catch {
      partageMemorise = false;
    }
  }
  return partageMemorise;
}

/** Vignette d'un modèle avec les données en cours (redessinée après une courte pause). */
function Vignette({
  modele,
  ressources,
  evenement,
  donnees,
}: {
  modele: ModeleAffiche;
  ressources: RessourcesAffiche | null;
  evenement: EvenementAffiche;
  donnees: DonneesAffiche;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !ressources) return;
    const minuteur = setTimeout(() => {
      const k = ctx.canvas.width / AFFICHE.largeur;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      dessinerAffiche(ctx, ressources, evenement, donnees, modele);
    }, 150);
    return () => clearTimeout(minuteur);
  }, [modele, ressources, evenement, donnees]);
  return <canvas ref={ref} width={216} height={384} className="block aspect-[9/16] w-full rounded-lg bg-black/5" aria-hidden="true" />;
}

const MODELES = Object.keys(MODELES_AFFICHE) as ModeleAffiche[];

function versBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image impossible à produire"))), "image/png"),
  );
}

/**
 * Éditeur de l'affiche « J'y serai ! » : tout se passe dans le navigateur, la photo n'est
 * envoyée nulle part. `surTelechargement` est appelé après chaque téléchargement ou partage.
 */
export function EditeurAffiche({
  evenement,
  partenaires,
  panels,
  roleImpose,
  modeleImpose = null,
  surTelechargement,
}: {
  evenement: EvenementAffiche;
  partenaires: PartenaireAffiche[];
  panels: readonly string[];
  roleImpose: RoleAffiche | null;
  /** Modèle imposé par le lien : pas de choix proposé. */
  modeleImpose?: ModeleAffiche | null;
  surTelechargement?: () => unknown;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ressources, setRessources] = useState<RessourcesAffiche | null>(null);
  const [erreurChargement, setErreurChargement] = useState(false);

  const choix = useMemo(() => libellesRole(roleImpose), [roleImpose]);
  const [nom, setNom] = useState("");
  const [profession, setProfession] = useState("");
  const [roleIndex, setRoleIndex] = useState(0);
  const [panel, setPanel] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [recadrage, setRecadrage] = useState<Recadrage>({ zoom: 1, dx: 0, dy: 0 });
  const [modeleChoisi, setModeleChoisi] = useState<ModeleAffiche>(MODELE_AFFICHE_PAR_DEFAUT);
  const modele = modeleImpose ?? modeleChoisi;
  const nPartenaires = ressources?.partenaires.length ?? partenaires.length;
  const zone = zonePhoto(modele, nPartenaires);
  const [erreurPhoto, setErreurPhoto] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<"telecharger" | "partager" | null>(null);
  const peutPartager = useSyncExternalStore(sansAbonnement, partageDeFichiers, () => false);
  const glisse = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);

  const role = choix[Math.min(roleIndex, choix.length - 1)];
  const estPaneliste = role.role === "PANELISTE";
  const libelleRole = role.libelle;

  // Chargement unique : police et logos
  useEffect(() => {
    let annule = false;
    chargerRessourcesAffiche(partenaires)
      .then((r) => !annule && setRessources(r))
      .catch(() => !annule && setErreurChargement(true));
    return () => {
      annule = true;
    };
  }, [partenaires]);

  // Libère la photo précédente
  useEffect(() => () => photo?.image.close(), [photo]);

  const donnees: DonneesAffiche = useMemo(
    () => ({
      nom,
      profession,
      role: libelleRole,
      panel: estPaneliste && panel ? panel : undefined,
      photo: photo ? { ...photo, ...recadrage } : null,
    }),
    [nom, profession, libelleRole, estPaneliste, panel, photo, recadrage],
  );

  // Rendu à chaque changement
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !ressources) return;
    dessinerAffiche(ctx, ressources, evenement, donnees, modele);
  }, [ressources, evenement, donnees, modele]);

  /** Recadrage ramené dans les limites de la zone photo du modèle. */
  function borner(r: Recadrage, z = zone): Recadrage {
    if (!photo) return r;
    const b = placerPhoto(photo, r, z);
    return { zoom: b.zoom, dx: b.dx, dy: b.dy };
  }

  function choisirModele(m: ModeleAffiche) {
    setModeleChoisi(m);
    setRecadrage((r) => borner(r, zonePhoto(m, nPartenaires)));
  }

  async function choisirPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier) return;
    setErreurPhoto(null);
    if (!fichier.type.startsWith("image/")) {
      setErreurPhoto("Choisissez une image (JPG ou PNG).");
      return;
    }
    try {
      setPhoto(await lirePhoto(fichier));
      setRecadrage({ zoom: 1, dx: 0, dy: 0 });
    } catch {
      setErreurPhoto("Cette image ne peut pas être lue. Essayez une photo JPG ou PNG.");
    }
  }

  /* Recadrage : glisser la photo sur l'aperçu */
  function versAffiche(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const k = AFFICHE.largeur / rect.width;
    return { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k };
  }

  function debutGlisse(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!photo) return;
    const p = versAffiche(e);
    if (!dansZonePhoto(zone, p.x, p.y)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    glisse.current = { x: p.x, y: p.y, dx: recadrage.dx, dy: recadrage.dy };
  }

  function glisser(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = glisse.current;
    if (!g || !photo) return;
    const p = versAffiche(e);
    setRecadrage(borner({ zoom: recadrage.zoom, dx: g.dx + p.x - g.x, dy: g.dy + p.y - g.y }));
  }

  function zoomer(zoom: number) {
    setRecadrage(borner({ ...recadrage, zoom }));
  }

  const manque = !photo ? "Ajoutez votre photo." : nom.trim().length < 2 ? "Écrivez votre nom." : null;

  async function exporter(mode: "telecharger" | "partager") {
    const canvas = canvasRef.current;
    if (!canvas || manque) return;
    setEnvoi(mode);
    try {
      const blob = await versBlob(canvas);
      const nomFichier = nomFichierAffiche(evenement.code, nom);
      if (mode === "partager") {
        const fichier = new File([blob], nomFichier, { type: "image/png" });
        try {
          await navigator.share({ files: [fichier], title: `${evenement.code} : j'y serai !` });
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return; // partage annulé
          throw err;
        }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = nomFichier;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      // Compteur : un échec n'empêche jamais le téléchargement
      Promise.resolve(surTelechargement?.()).catch(() => undefined);
    } catch {
      setErreurPhoto("L'image n'a pas pu être enregistrée. Réessayez.");
    } finally {
      setEnvoi(null);
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_minmax(0,360px)] md:items-start">
      <div className="flex flex-col gap-5">
        {!modeleImpose && (
          <fieldset>
            <legend className={`${styles.libelle} mb-2 block`}>Modèle</legend>
            <div className="grid grid-cols-3 gap-3">
              {MODELES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => choisirModele(m)}
                  aria-pressed={m === modele}
                  className={`group relative rounded-xl border-2 p-1.5 text-left transition-colors ${
                    m === modele ? "border-primary bg-primary/[0.06]" : "border-black/10 hover:border-primary/50"
                  }`}
                >
                  <Vignette modele={m} ressources={ressources} evenement={evenement} donnees={donnees} />
                  <span className="mt-1.5 block truncate px-0.5 text-[12px] font-bold text-black">{MODELES_AFFICHE[m].nom}</span>
                  <span className="block truncate px-0.5 text-[11px] text-black/45">{MODELES_AFFICHE[m].description}</span>
                  {m === modele && (
                    <span className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-black">
                      <Check size={14} strokeWidth={3} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <span className={`${styles.libelle} mb-2 block`}>Votre photo</span>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-black/10 px-4 py-4 text-sm font-semibold text-black/70 transition-colors hover:border-primary hover:bg-primary/[0.04]">
            <ImagePlus size={22} className="shrink-0 text-primary" />
            <span>{photo ? "Changer de photo" : "Choisir une photo"}</span>
            <input type="file" accept="image/*" onChange={choisirPhoto} className="sr-only" />
          </label>
          {photo && (
            <div className="mt-3 flex items-center gap-3">
              <ZoomOut size={16} className="shrink-0 text-black/40" />
              <input
                type="range"
                min={ZOOM_MIN}
                max={Math.min(3, ZOOM_MAX)}
                step={0.01}
                value={recadrage.zoom}
                onChange={(e) => zoomer(Number(e.target.value))}
                aria-label="Zoom de la photo"
                className="w-full accent-[#ff9800]"
              />
              <ZoomIn size={16} className="shrink-0 text-black/40" />
            </div>
          )}
          {photo && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-black/45">
              <Move size={13} /> Faites glisser la photo sur l&apos;aperçu pour la cadrer ; réduisez le zoom pour en voir davantage.
            </p>
          )}
          {erreurPhoto && (
            <p role="alert" className={`${styles.alerteErreur} mt-3`}>
              {erreurPhoto}
            </p>
          )}
          <p className="mt-2 text-[12px] text-black/40">Votre photo reste sur votre appareil : elle n&apos;est envoyée nulle part.</p>
        </div>

        <label className="block">
          <span className={`${styles.libelle} mb-2 block`}>Nom complet</span>
          <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={LIMITES_AFFICHE.nom} placeholder="Ex. Mamadou Diallo" className={styles.champ} autoComplete="name" />
        </label>

        <label className="block">
          <span className={`${styles.libelle} mb-2 block`}>Profession</span>
          <input
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            maxLength={LIMITES_AFFICHE.profession}
            placeholder="Ex. Étudiant en L3 Informatique"
            className={styles.champ}
          />
        </label>

        {choix.length > 1 && (
          <label className="block">
            <span className={`${styles.libelle} mb-2 block`}>Je serai</span>
            <select value={roleIndex} onChange={(e) => setRoleIndex(Number(e.target.value))} className={styles.champ}>
              {choix.map((c, i) => (
                <option key={c.libelle} value={i}>
                  {c.libelle}
                </option>
              ))}
            </select>
          </label>
        )}

        {estPaneliste && panels.length > 0 && (
          <label className="block">
            <span className={`${styles.libelle} mb-2 block`}>Panel (facultatif)</span>
            <select value={panel} onChange={(e) => setPanel(e.target.value)} className={styles.champ}>
              <option value="">Ne pas afficher</option>
              {panels.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex flex-col gap-3 border-t border-black/5 pt-5 sm:flex-row">
          <button type="button" disabled={!!manque || !!envoi || !ressources} onClick={() => exporter("telecharger")} className={`${styles.boutonPrincipal} justify-center`}>
            {envoi === "telecharger" ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />} Télécharger l&apos;affiche
          </button>
          {peutPartager && (
            <button type="button" disabled={!!manque || !!envoi || !ressources} onClick={() => exporter("partager")} className={`${styles.boutonSecondaire} justify-center`}>
              {envoi === "partager" ? <LoaderCircle size={16} className="animate-spin" /> : <Share2 size={16} />} Partager
            </button>
          )}
        </div>
        {manque && <p className="-mt-2 text-[12px] text-black/45">{manque}</p>}
      </div>

      <div className="order-first md:order-none md:sticky md:top-6">
        <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl bg-[#0b3d2b] shadow-xl">
          <canvas
            ref={canvasRef}
            width={AFFICHE.largeur}
            height={AFFICHE.hauteur}
            onPointerDown={debutGlisse}
            onPointerMove={glisser}
            onPointerUp={() => (glisse.current = null)}
            onPointerCancel={() => (glisse.current = null)}
            className={`block aspect-[9/16] w-full ${photo ? "touch-none" : ""}`}
            aria-label="Aperçu de l'affiche"
            role="img"
          />
          {!ressources && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
              {erreurChargement ? "Aperçu indisponible : rechargez la page." : <LoaderCircle className="animate-spin" />}
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[12px] text-black/40">Format story 1080 × 1920 (WhatsApp, Instagram, Facebook)</p>
      </div>
    </div>
  );
}
