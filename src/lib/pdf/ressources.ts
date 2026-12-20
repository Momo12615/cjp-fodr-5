import { readFile } from "node:fs/promises";
import path from "node:path";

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

let enCours: Promise<Ressources> | null = null;

export function chargerRessources(): Promise<Ressources> {
  enCours ??= (async () => {
    const [modele, policeNom, policeTexte, policeItalique] = await Promise.all([
      readFile(path.join(process.cwd(), "assets", "modele", "certificat-vierge.pdf")),
      readFile(path.join(process.cwd(), "assets", "fonts", "PlayfairDisplay-Bold.ttf")),
      readFile(path.join(process.cwd(), "assets", "fonts", "LiberationSans-Regular.ttf")),
      readFile(path.join(process.cwd(), "assets", "fonts", "LiberationSans-Italic.ttf")),
    ]);
    return { modele, policeNom, policeTexte, policeItalique };
  })().catch((erreur) => {
    enCours = null; // permettre un nouvel essai au prochain appel
    throw erreur;
  });
  return enCours;
}
