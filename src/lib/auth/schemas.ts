import { z } from "zod";

import { LONGUEUR_MIN_MOT_DE_PASSE } from "./regles";

/** Choix d'un mot de passe (invitation, mot de passe oublié) : mêmes règles partout. */
export const CHAMPS_NOUVEAU_MOT_DE_PASSE = {
  motDePasse: z
    .string()
    .min(LONGUEUR_MIN_MOT_DE_PASSE, `${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins.`)
    .max(200, "200 caractères au plus."),
  confirmation: z.string(),
};

/** À passer à `.refine(...)`. */
export const confirmationIdentique: [
  (d: { motDePasse: string; confirmation: string }) => boolean,
  { path: string[]; message: string },
] = [(d) => d.motDePasse === d.confirmation, { path: ["confirmation"], message: "Les deux mots de passe ne correspondent pas." }];
