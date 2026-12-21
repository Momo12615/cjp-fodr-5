/**
 * Candidats (participants) : validation de la fiche, filtre de recherche de
 * l'administration et export CSV. Sans accès à la base : testable seul.
 */
import { z } from "zod";

import { formaterNom } from "./noms";
import { normaliserNom } from "./recherche";

export const PAR_PAGE = 25;

const texte = (max: number) => z.string().trim().max(max, `${max} caractères au plus.`);

export const schemaCandidat = z.object({
  prenom: texte(80).min(1, "Le prénom est obligatoire."),
  nom: texte(80),
  email: texte(120)
    .toLowerCase()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Adresse e-mail invalide."),
  telephone: texte(30)
    .transform((v) => v.replace(/[\s.-]+/g, " ").trim())
    .refine((v) => v === "" || /^\+?\d[\d ]{5,19}$/.test(v), "Numéro invalide (chiffres, espaces, « + » au début)."),
  majCertificats: z.boolean(),
});

export type SaisieCandidat = { prenom: string; nom: string; email: string; telephone: string; majCertificats: boolean };
export type ErreursCandidat = Partial<Record<keyof SaisieCandidat | "general", string>>;
export type DonneesCandidat = {
  prenom: string;
  nom: string;
  email: string | null;
  telephone: string | null;
  majCertificats: boolean;
};

export function lireSaisieCandidat(formData: FormData): SaisieCandidat {
  const lire = (cle: string) => String(formData.get(cle) ?? "");
  return {
    prenom: lire("prenom"),
    nom: lire("nom"),
    email: lire("email"),
    telephone: lire("telephone"),
    majCertificats: formData.get("majCertificats") === "on",
  };
}

export function validerCandidat(
  saisie: SaisieCandidat,
): { ok: true; donnees: DonneesCandidat } | { ok: false; erreurs: ErreursCandidat } {
  const r = schemaCandidat.safeParse(saisie);
  if (!r.success) {
    const erreurs: ErreursCandidat = {};
    for (const i of r.error.issues) {
      const champ = i.path[0] as keyof SaisieCandidat;
      erreurs[champ] ??= i.message;
    }
    return { ok: false, erreurs };
  }
  const d = r.data;
  return {
    ok: true,
    donnees: {
      prenom: formaterNom(d.prenom),
      nom: formaterNom(d.nom),
      email: d.email || null,
      telephone: d.telephone || null,
      majCertificats: d.majCertificats,
    },
  };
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
    return {
      OR: [
        { prenom: { contains: mot, mode: "insensitive" as const } },
        { nom: { contains: mot, mode: "insensitive" as const } },
        { email: { contains: mot, mode: "insensitive" as const } },
        { telephone: { contains: mot.replace(/\s+/g, "") } },
        ...(sansAccents
          ? [{ inscriptions: { some: { certificat: { is: { nomNormalise: { contains: sansAccents } } } } } }]
          : []),
      ],
    };
  });
}

/** Conditions communes à la liste et à l'export : recherche, et formation suivie. */
export function whereCandidats(q: string, formation: string) {
  return {
    AND: [...filtreRecherche(q), ...(formation ? [{ inscriptions: { some: { formationId: formation } } }] : [])],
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
