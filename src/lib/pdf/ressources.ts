import { readFile } from "node:fs/promises";
import path from "node:path";

import type { IdModele } from "./modeles";

/**
 * Fichiers nécessaires à la génération, lus une seule fois puis gardés en mémoire.
 * Ils sont dans `assets/` (et non `public/`) : le modèle n'a pas à être
 * téléchargeable directement. `next.config.ts` les inclut dans le déploiement.
 *
 * Les chemins sont écrits en entier (pas de variable intermédiaire) : sinon
 * Turbopack ne peut pas les analyser et embarque tout le projet au déploiement.
 */
export const FICHIERS = {
  modele: path.join(process.cwd(), "assets", "modele", "certificat-vierge.pdf"),
  policeNom: path.join(process.cwd(), "assets", "fonts", "PlayfairDisplay-Bold.ttf"),
  policeTexte: path.join(process.cwd(), "assets", "fonts", "LiberationSans-Regular.ttf"),
  policeItalique: path.join(process.cwd(), "assets", "fonts", "LiberationSans-Italic.ttf"),
} as const;

export type Ressources = { [K in keyof typeof FICHIERS]: Uint8Array };

/** PDF vierge de chaque modèle (chemins écrits en entier, cf. plus haut). */
function cheminModele(id: IdModele): string {
  switch (id) {
    case "classique":
      return path.join(process.cwd(), "assets", "modele", "certificat-vierge.pdf");
    case "cjp":
      return path.join(process.cwd(), "assets", "modele", "certificat-cjp.pdf");
    case "fodr5":
      return path.join(process.cwd(), "assets", "modele", "certificat-fodr5.pdf");
  }
}

/** Miniature (JPEG) de chaque modèle, affichée dans l'administration. */
export function cheminMiniature(id: IdModele): string {
  switch (id) {
    case "classique":
      return path.join(process.cwd(), "assets", "modele", "certificat-vierge-miniature.jpg");
    case "cjp":
      return path.join(process.cwd(), "assets", "modele", "certificat-cjp-miniature.jpg");
    case "fodr5":
      return path.join(process.cwd(), "assets", "modele", "certificat-fodr5-miniature.jpg");
  }
}

const enCours = new Map<IdModele, Promise<Ressources>>();

export function chargerRessources(id: IdModele = "classique"): Promise<Ressources> {
  let p = enCours.get(id);
  if (!p) {
    p = (async () => {
      const [modele, policeNom, policeTexte, policeItalique] = await Promise.all([
        readFile(cheminModele(id)),
        readFile(path.join(process.cwd(), "assets", "fonts", "PlayfairDisplay-Bold.ttf")),
        readFile(path.join(process.cwd(), "assets", "fonts", "LiberationSans-Regular.ttf")),
        readFile(path.join(process.cwd(), "assets", "fonts", "LiberationSans-Italic.ttf")),
      ]);
      return { modele, policeNom, policeTexte, policeItalique };
    })().catch((erreur) => {
      enCours.delete(id); // permettre un nouvel essai au prochain appel
      throw erreur;
    });
    enCours.set(id, p);
  }
  return p;
}
