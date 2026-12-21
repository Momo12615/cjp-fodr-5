/**
 * Candidats (participants) : validation de la fiche et de l'inscription, filtres de
 * recherche de l'administration, export CSV. Sans accès à la base : testable seul.
 */
import { z } from "zod";

import { formaterNom } from "./noms";
import { normaliserNom } from "./recherche";
import { DEPARTEMENTS } from "./site";
import { normaliserTelephone } from "./telephone";

export const PAR_PAGE = 25;

export const SEXES = { M: "Masculin", F: "Féminin" } as const;
export const LICENCES = ["L1", "L2", "L3"] as const;
export type Sexe = keyof typeof SEXES;
export type Licence = (typeof LICENCES)[number];

const texte = (max: number) => z.string().trim().max(max, `${max} caractères au plus.`);

const champsFiche = {
  prenom: texte(80).min(1, "Le prénom est obligatoire."),
  nom: texte(80).min(1, "Le nom est obligatoire."),
  sexe: z.enum(["M", "F"], { error: "Choisissez le sexe." }),
  telephone: z
    .string()
    .transform((v, ctx) => {
      const n = normaliserTelephone(v);
      if (!n) {
        ctx.addIssue({
          code: "custom",
          message: v.trim() ? "Numéro invalide (ex. 620 12 34 56 ou +224 620 12 34 56)." : "Le téléphone est obligatoire.",
        });
        return z.NEVER;
      }
      return n;
    }),
  email: texte(120)
    .toLowerCase()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Adresse e-mail invalide."),
  licence: z.enum(LICENCES, { error: "Choisissez la licence." }),
  departement: z.enum(DEPARTEMENTS, { error: "Choisissez le département." }),
};

export const schemaFiche = z.object({ ...champsFiche, majCertificats: z.boolean() });
export const schemaInscription = z.object({
  ...champsFiche,
  formationId: z.string().trim().min(1, "Choisissez la formation à suivre."),
});

/** Ce que contient un formulaire (tout en texte, tel que saisi). */
export type SaisieCandidat = {
  prenom: string;
  nom: string;
  sexe: string;
  telephone: string;
  email: string;
  licence: string;
  departement: string;
  majCertificats: boolean;
};
export type SaisieInscription = Omit<SaisieCandidat, "majCertificats"> & { formationId: string };

export type ErreursCandidat = Partial<Record<keyof SaisieCandidat | "general", string>>;
export type ErreursInscription = Partial<Record<keyof SaisieInscription | "general", string>>;

export type DonneesFiche = {
  prenom: string;
  nom: string;
  sexe: Sexe;
  telephone: string;
  email: string | null;
  licence: Licence;
  departement: string;
};
export type DonneesCandidat = DonneesFiche & { majCertificats: boolean };
export type DonneesInscription = DonneesFiche & { formationId: string };

export const SAISIE_VIDE: SaisieInscription = {
  prenom: "",
  nom: "",
  sexe: "",
  telephone: "",
  email: "",
  licence: "",
  departement: "",
  formationId: "",
};

function lire(formData: FormData, cle: string): string {
  return String(formData.get(cle) ?? "");
}

export function lireSaisieCandidat(formData: FormData): SaisieCandidat {
  return {
    prenom: lire(formData, "prenom"),
    nom: lire(formData, "nom"),
    sexe: lire(formData, "sexe"),
    telephone: lire(formData, "telephone"),
    email: lire(formData, "email"),
    licence: lire(formData, "licence"),
    departement: lire(formData, "departement"),
    majCertificats: formData.get("majCertificats") === "on",
  };
}

export function lireSaisieInscription(formData: FormData): SaisieInscription {
  const { majCertificats: _ignore, ...fiche } = lireSaisieCandidat(formData);
  void _ignore;
  return { ...fiche, formationId: lire(formData, "formationId") };
}

function erreursDe<T extends string>(issues: z.core.$ZodIssue[]): Partial<Record<T, string>> {
  const erreurs: Partial<Record<T, string>> = {};
  for (const i of issues) {
    const champ = i.path[0] as T;
    erreurs[champ] ??= i.message;
  }
  return erreurs;
}

function miseEnForme<T extends z.infer<typeof schemaFiche> | z.infer<typeof schemaInscription>>(d: T) {
  return { ...d, prenom: formaterNom(d.prenom), nom: formaterNom(d.nom), email: d.email || null };
}

export function validerCandidat(
  saisie: SaisieCandidat,
): { ok: true; donnees: DonneesCandidat } | { ok: false; erreurs: ErreursCandidat } {
  const r = schemaFiche.safeParse(saisie);
  return r.success ? { ok: true, donnees: miseEnForme(r.data) } : { ok: false, erreurs: erreursDe(r.error.issues) };
}

export function validerInscription(
  saisie: SaisieInscription,
): { ok: true; donnees: DonneesInscription } | { ok: false; erreurs: ErreursInscription } {
  const r = schemaInscription.safeParse(saisie);
  return r.success ? { ok: true, donnees: miseEnForme(r.data) } : { ok: false, erreurs: erreursDe(r.error.issues) };
}

/** Nom imprimé sur le certificat : « Prénom Nom », mis en forme. */
export function nomComplet(prenom: string, nom: string): string {
  return formaterNom(`${prenom} ${nom}`);
}

/**
 * Filtre Prisma de la recherche admin : chaque mot doit figurer dans le prénom, le nom,
 * l'e-mail, le téléphone ou le nom (sans accents) d'un de ses certificats.
 */
export function filtreRecherche(q: string) {
  const mots = q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
  return mots.map((mot) => {
    const sansAccents = normaliserNom(mot);
    const chiffres = mot.replace(/\D/g, "");
    return {
      OR: [
        { prenom: { contains: mot, mode: "insensitive" as const } },
        { nom: { contains: mot, mode: "insensitive" as const } },
        { email: { contains: mot, mode: "insensitive" as const } },
        ...(chiffres.length >= 3 ? [{ telephone: { contains: chiffres } }] : []),
        ...(sansAccents
          ? [{ inscriptions: { some: { certificat: { is: { nomNormalise: { contains: sansAccents } } } } } }]
          : []),
      ],
    };
  });
}

export type FiltresCandidats = { q: string; formation: string; sexe: string; licence: string; departement: string };

/** Conditions communes à la liste et à l'export. Les valeurs inconnues sont ignorées. */
export function whereCandidats(f: FiltresCandidats) {
  return {
    AND: [
      ...filtreRecherche(f.q),
      ...(f.formation ? [{ inscriptions: { some: { formationId: f.formation } } }] : []),
      ...(Object.hasOwn(SEXES, f.sexe) ? [{ sexe: f.sexe as Sexe }] : []),
      ...((LICENCES as readonly string[]).includes(f.licence) ? [{ licence: f.licence as Licence }] : []),
      ...((DEPARTEMENTS as readonly string[]).includes(f.departement) ? [{ departement: f.departement }] : []),
    ],
  };
}

/**
 * Cellule CSV (séparateur « ; » pour Excel en français). Neutralise les formules :
 * une cellule qui commence par = + - @ est préfixée d'une apostrophe.
 */
export function celluleCsv(valeur: string | number | null | undefined): string {
  let v = valeur == null ? "" : String(valeur);
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function ligneCsv(cellules: (string | number | null | undefined)[]): string {
  return cellules.map(celluleCsv).join(";");
}
