import { z } from "zod";

/**
 * Validation des formations (création et modification), indépendante de la base
 * pour pouvoir être testée seule. Les mêmes règles s'appliquent côté serveur
 * quel que soit le formulaire d'origine.
 */

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Champ texte facultatif : vide → null. */
const texteFacultatif = (max: number, nom: string) =>
  z
    .string()
    .trim()
    .max(max, `${nom} : ${max} caractères maximum.`)
    .transform((v) => (v === "" ? null : v));

const date = (nom: string) =>
  z
    .string()
    .regex(DATE, `${nom} : date invalide.`)
    .refine((v) => !Number.isNaN(new Date(v).getTime()), `${nom} : date invalide.`);

export const schemaFormation = z
  .object({
    titre: z
      .string()
      .transform((v) => v.normalize("NFC").replace(/\s+/g, " ").trim())
      .pipe(z.string().min(3, "Titre : 3 caractères minimum.").max(250, "Titre : 250 caractères maximum.")),
    description: texteFacultatif(2000, "Description"),
    dateDebut: date("Date de début"),
    dateFin: date("Date de fin"),
    evenement: texteFacultatif(40, "Événement"),
    lieu: texteFacultatif(120, "Lieu"),
    capacite: z
      .string()
      .trim()
      .transform((v, ctx) => {
        if (v === "") return null;
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1 || n > 10000) {
          ctx.addIssue({ code: "custom", message: "Capacité : nombre entier entre 1 et 10 000." });
          return z.NEVER;
        }
        return n;
      }),
    inscriptionsOuvertes: z.boolean(),
  })
  .refine((f) => f.dateFin >= f.dateDebut, {
    path: ["dateFin"],
    message: "La date de fin précède la date de début.",
  });

export type DonneesFormation = z.output<typeof schemaFormation>;
export type ChampFormation = keyof z.input<typeof schemaFormation>;

/** Valeurs brutes du formulaire, renvoyées pour réafficher la saisie en cas d'erreur. */
export type SaisieFormation = Record<Exclude<ChampFormation, "inscriptionsOuvertes">, string> & {
  inscriptionsOuvertes: boolean;
};

export function lireSaisieFormation(formData: FormData): SaisieFormation {
  const texte = (cle: string) => String(formData.get(cle) ?? "");
  return {
    titre: texte("titre"),
    description: texte("description"),
    dateDebut: texte("dateDebut"),
    dateFin: texte("dateFin"),
    evenement: texte("evenement"),
    lieu: texte("lieu"),
    capacite: texte("capacite"),
    inscriptionsOuvertes: formData.get("inscriptionsOuvertes") === "on",
  };
}

export type ErreursFormation = Partial<Record<ChampFormation | "general", string>>;

export function validerFormation(
  saisie: SaisieFormation,
): { ok: true; donnees: DonneesFormation } | { ok: false; erreurs: ErreursFormation } {
  const r = schemaFormation.safeParse(saisie);
  if (r.success) return { ok: true, donnees: r.data };
  const erreurs: ErreursFormation = {};
  for (const issue of r.error.issues) {
    const champ = (issue.path[0] as ChampFormation | undefined) ?? "general";
    erreurs[champ] ??= issue.message;
  }
  return { ok: false, erreurs };
}

/** « L’intégration de l’IA » → « l-integration-de-l-ia » */
export function creerSlug(titre: string): string {
  const slug = titre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return slug || "formation";
}

/** Date « AAAA-MM-JJ » → Date UTC à minuit (colonne @db.Date). */
export function versDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Date → « AAAA-MM-JJ » pour un champ <input type="date">. */
export function versIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
