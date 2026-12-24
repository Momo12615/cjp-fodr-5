/** Frise « Notre parcours » de l'accueil et bilan des éditions (règles testées, sans base). */
import { periodeCourte } from "./dates";
import type { Edition } from "./regles-editions";

export type EtapeParcours = {
  code: string;
  annee: number;
  libelle: string;
  theme: string;
  chiffres: { valeur: number; libelle: string }[];
  citation?: { texte: string; auteur: string };
  photos: { image: string; alt: string; largeur: number; hauteur: number }[];
};

export const PHOTOS_BILAN_MAX = 3;
export const LIMITES_BILAN = { citation: 250, citationAuteur: 80, participants: 100_000 } as const;

export type SaisieBilan = { participants: string; citation: string; citationAuteur: string };
export type ErreursBilan = Partial<Record<keyof SaisieBilan | "general", string>>;

export function validerBilan(s: SaisieBilan): ErreursBilan {
  const e: ErreursBilan = {};
  const L = LIMITES_BILAN;
  if (s.participants && (!/^\d+$/.test(s.participants) || Number(s.participants) < 1 || Number(s.participants) > L.participants)) {
    e.participants = "Nombre entier attendu (ex. 1200).";
  }
  if (s.citation.length > L.citation) e.citation = `${L.citation} caractères au plus.`;
  if (s.citationAuteur.length > L.citationAuteur) e.citationAuteur = `${L.citationAuteur} caractères au plus.`;
  return e;
}

/** Une édition entre dans la frise le lendemain de son dernier jour. */
export function estTerminee(e: { fin: string }, aujourdhui: string): boolean {
  return e.fin < aujourdhui;
}

export type EditionBilan = Edition & {
  /** Saisi dans le bilan ; sinon le nombre d'inscrits aux formations */
  participants: number | null;
  inscrits: number;
  formations: number;
  citation: string;
  citationAuteur: string;
  photos: { id: string; largeur: number; hauteur: number }[];
};

export function etapeDepuisEdition(e: EditionBilan): EtapeParcours {
  const periode = periodeCourte(new Date(`${e.debut}T00:00:00Z`), new Date(`${e.fin}T00:00:00Z`));
  const chiffres = [
    e.participants ? { valeur: e.participants, libelle: "Participants" } : { valeur: e.inscrits, libelle: "Participants aux formations" },
    { valeur: e.formations, libelle: e.formations > 1 ? "Formations" : "Formation" },
    { valeur: e.panels.length, libelle: e.panels.length > 1 ? "Panels" : "Panel" },
  ];
  return {
    code: e.code,
    annee: Number(e.debut.slice(0, 4)),
    libelle: `${e.edition} · ${periode}`,
    theme: e.theme,
    chiffres: chiffres.filter((c) => c.valeur > 0),
    citation: e.citation ? { texte: e.citation, auteur: e.citationAuteur } : undefined,
    photos: e.photos.map((p, i) => ({ image: `/api/editions/photos/${p.id}`, alt: `${e.code}, photo ${i + 1}`, largeur: p.largeur, hauteur: p.hauteur })),
  };
}

/** Historique (site.ts), puis les éditions terminées de la base, dans l'ordre des dates. Un code déjà dans l'historique n'est pas répété. */
export function construireParcours(historique: EtapeParcours[], editions: EditionBilan[], aujourdhui: string): EtapeParcours[] {
  const connus = new Set(historique.map((h) => h.code));
  const suite = editions
    .filter((e) => estTerminee(e, aujourdhui) && !connus.has(e.code))
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .map(etapeDepuisEdition);
  return [...historique, ...suite].sort((a, b) => a.annee - b.annee);
}

const NOMBRES = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];

/** « quatre éditions », « cinq éditions »… (en chiffres au-delà de seize). */
export function titreParcours(n: number): string {
  return `${NOMBRES[n] ?? n} édition${n > 1 ? "s" : ""}`;
}
