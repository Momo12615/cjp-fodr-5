/**
 * Inscriptions : messages de refus du formulaire public et repérage des doublons probables.
 * Sans accès à la base : testable seul.
 */
import type { ErreursInscription } from "./candidats";
import { normaliserNom } from "./recherche";

/**
 * Refus montrés au public. Ils ne disent jamais que le contrôle se fait sur le téléphone ou
 * l'e-mail : il suffirait d'en changer pour s'inscrire deux fois. L'administration garde le détail.
 */
export const REFUS_PUBLIC = {
  autreFormation: { general: "Vous ne pouvez pas suivre deux formations en même temps." },
  memeFormation: { general: "Vous êtes déjà inscrit à cette formation." },
  /** E-mail d'une autre fiche : peut-être un ancien participant qui a changé de numéro. */
  aVerifier: { general: "Inscription impossible. Contactez le club." },
} satisfies Record<string, ErreursInscription>;

export type InscritAComparer = {
  candidatId: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  formation: string;
};

/** Même clé pour « Diallo Aïssatou » et « AISSATOU DIALLO » : sans accents, ordre des mots ignoré. */
function cleNom(prenom: string, nom: string): string {
  return normaliserNom(`${prenom} ${nom}`).split(/[ '-]+/).filter(Boolean).sort().join(" ");
}

/**
 * Personnes inscrites sous plusieurs fiches au même nom (à appeler pour une seule édition).
 * Simple alerte : deux personnes différentes peuvent porter le même nom.
 */
export function doublonsProbables(inscrits: InscritAComparer[]): InscritAComparer[][] {
  const groupes = new Map<string, InscritAComparer[]>();
  for (const i of inscrits) {
    const cle = cleNom(i.prenom, i.nom);
    if (cle) groupes.set(cle, [...(groupes.get(cle) ?? []), i]);
  }
  return [...groupes.values()].filter((g) => new Set(g.map((i) => i.candidatId)).size > 1);
}
