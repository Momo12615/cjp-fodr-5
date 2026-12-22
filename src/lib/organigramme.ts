/**
 * Organigramme du comité d'organisation (fonctions pures, testées, utilisables côté client).
 * Chaque membre appartient à un pôle = un étage de l'arbre, de haut en bas.
 */

export const POLES_COMITE = {
  DIRECTION: "Direction",
  ORGANISATION: "Organisation et communication",
  FORMATIONS: "Formations",
  RESSOURCES: "Ressources humaines et trésorerie",
  AUTRE: "Autres membres",
} as const;
export type PoleComite = keyof typeof POLES_COMITE;
export const ORDRE_POLES = Object.keys(POLES_COMITE) as PoleComite[];

export function estPoleComite(v: unknown): v is PoleComite {
  return typeof v === "string" && Object.hasOwn(POLES_COMITE, v);
}

/** Pictogramme affiché quand le membre n'a pas de photo. */
export type IconeComite = "couronne" | "equipe" | "organisation" | "communication" | "formation" | "ressources" | "tresor" | "membre";

const sansAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Pictogramme d'après le poste (mots-clés), sinon d'après le pôle. */
export function iconePoste(poste: string, pole: PoleComite): IconeComite {
  const p = sansAccents(poste);
  if (/president/.test(p)) return "couronne";
  if (/coordinat|secretaire general|vice/.test(p)) return "equipe";
  if (/communication|information|media|presse/.test(p)) return "communication";
  if (/tresor|financ|comptab/.test(p)) return "tresor";
  if (/ressources humaines|\brh\b/.test(p)) return "ressources";
  if (/formation|pedagog/.test(p)) return "formation";
  if (/organisation|logistique/.test(p)) return "organisation";
  return ({ DIRECTION: "equipe", ORGANISATION: "organisation", FORMATIONS: "formation", RESSOURCES: "ressources", AUTRE: "membre" } as const)[pole];
}

/**
 * Regroupe les membres par pôle (dans l'ordre de l'arbre), puis coupe chaque pôle en lignes
 * de `parLigne` au plus, pour que les traits de l'arbre restent droits.
 */
export function etagesOrganigramme<T extends { pole: PoleComite }>(membres: T[], parLigne = 5): { pole: PoleComite; membres: T[] }[] {
  const etages: { pole: PoleComite; membres: T[] }[] = [];
  for (const pole of ORDRE_POLES) {
    const du = membres.filter((m) => m.pole === pole);
    for (let i = 0; i < du.length; i += parLigne) etages.push({ pole, membres: du.slice(i, i + parLigne) });
  }
  return etages;
}
