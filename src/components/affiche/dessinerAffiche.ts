/**
 * Dessin de l'affiche « J'y serai ! » (format story 1080 × 1920) sur un canevas, dans le
 * navigateur : la photo ne quitte jamais l'appareil de la personne. Un fichier par modèle.
 */
import type { ModeleAffiche } from "@/lib/affiche";

import { dessinerCjp } from "./modeles/cjp";
import { dessinerFodr5 } from "./modeles/fodr5";
import { dessinerMagazine } from "./modeles/magazine";
import type { Ctx, DonneesAffiche, EvenementAffiche, RessourcesAffiche } from "./outils";

export { chargerRessourcesAffiche } from "./outils";
export type { DonneesAffiche, EvenementAffiche, ImageAffiche, RessourcesAffiche } from "./outils";

const MODELES: Record<ModeleAffiche, (ctx: Ctx, r: RessourcesAffiche, e: EvenementAffiche, d: DonneesAffiche) => void> = {
  fodr5: dessinerFodr5,
  cjp: dessinerCjp,
  magazine: dessinerMagazine,
};

/** Dessine l'affiche complète sur un canevas de 1080 × 1920. */
export function dessinerAffiche(
  ctx: Ctx,
  r: RessourcesAffiche,
  e: EvenementAffiche,
  d: DonneesAffiche,
  modele: ModeleAffiche,
) {
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = 1;
  MODELES[modele](ctx, r, e, d);
  ctx.restore();
}
