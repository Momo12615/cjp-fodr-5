/** Règles des éditions du forum, communes au formulaire (navigateur) et aux actions (serveur). */

/** Une édition telle qu'utilisée par les pages (dates : « AAAA-MM-JJ », jours civils en UTC). */
export type Edition = {
  code: string;
  edition: string;
  nom: string;
  theme: string;
  sousTheme: string;
  panels: string[];
  debut: string;
  fin: string;
  lieu: string;
};

export const LIMITES_EDITION = { code: 20, edition: 40, nom: 100, theme: 100, sousTheme: 300, lieu: 80, panel: 160, panels: 10 } as const;

/** `anciens[i]` : intitulé du panel i avant modification (vide s'il est nouveau). */
export type SaisieEdition = Edition & { anciens: string[] };
export type ErreursEdition = Partial<Record<Exclude<keyof Edition, "panels"> | "panels" | "general", string>>;

export function lireSaisieEdition(formData: FormData): SaisieEdition {
  const net = (v: FormDataEntryValue | null | undefined) => String(v ?? "").normalize("NFC").trim().replace(/\s+/g, " ");
  const lire = (cle: string) => net(formData.get(cle));
  const anciens = formData.getAll("panelAncien").map(String);
  // Les lignes vides sont ignorées.
  const lignes = formData
    .getAll("panel")
    .map((p, i) => ({ texte: net(p), ancien: anciens[i] ?? "" }))
    .filter((l) => l.texte);
  return {
    code: lire("code").toUpperCase(),
    edition: lire("edition"),
    nom: lire("nom"),
    theme: lire("theme"),
    sousTheme: lire("sousTheme"),
    panels: lignes.map((l) => l.texte),
    anciens: lignes.map((l) => l.ancien),
    debut: lire("debut"),
    fin: lire("fin"),
    lieu: lire("lieu"),
  };
}

function dateValide(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function validerEdition(s: SaisieEdition): ErreursEdition {
  const L = LIMITES_EDITION;
  const e: ErreursEdition = {};
  if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(s.code) || s.code.length > L.code) e.code = "Code attendu : lettres, chiffres et tirets (ex. FODR-6).";
  for (const [champ, message] of [
    ["edition", "Indiquez l'édition (ex. 6ème édition)."],
    ["nom", "Le nom du forum est obligatoire."],
    ["theme", "Le thème est obligatoire (il est imprimé sur les affiches)."],
    ["lieu", "Le lieu est obligatoire."],
  ] as const) {
    if (s[champ].length < 2) e[champ] = message;
    else if (s[champ].length > L[champ]) e[champ] = `${L[champ]} caractères au plus.`;
  }
  if (s.sousTheme.length > L.sousTheme) e.sousTheme = `${L.sousTheme} caractères au plus.`;
  if (!dateValide(s.debut)) e.debut = "Date invalide.";
  if (!dateValide(s.fin)) e.fin = "Date invalide.";
  else if (!e.debut && s.fin < s.debut) e.fin = "La date de fin précède la date de début.";
  if (s.panels.length > L.panels) e.panels = `${L.panels} panels au plus.`;
  else if (s.panels.some((p) => p.length > L.panel)) e.panels = `${L.panel} caractères au plus par panel.`;
  else if (new Set(s.panels.map((p) => p.toLocaleLowerCase("fr-FR"))).size < s.panels.length) e.panels = "Deux panels ont le même intitulé.";
  return e;
}

/** Panels renommés (ancien → nouvel intitulé), pour que les fiches des panélistes suivent. */
export function panelsRenommes(s: SaisieEdition, enregistres: readonly string[]): { de: string; vers: string }[] {
  return s.panels
    .map((vers, i) => ({ de: s.anciens[i] ?? "", vers }))
    .filter((r) => r.de !== r.vers && enregistres.includes(r.de));
}

export type StatutEdition = "en-cours" | "a-venir" | "passee";

/** « en cours » = affichée sur le site ; sinon à venir ou passée selon sa date de fin. */
export function statutEdition(e: { code: string; fin: string }, codeEnCours: string, aujourdhui: string): StatutEdition {
  if (e.code === codeEnCours) return "en-cours";
  return e.fin >= aujourdhui ? "a-venir" : "passee";
}

/** Valeurs proposées pour l'édition suivante : « FODR-5 » → « FODR-6 », « 6ème édition », même nom et même lieu. */
export function proposerSuivante(editions: Edition[]): Edition {
  const vide = { edition: "", nom: "", theme: "", sousTheme: "", panels: [], debut: "", fin: "", lieu: "" };
  const numero = (e: Edition) => Number(/-(\d+)$/.exec(e.code)?.[1] ?? 0);
  const derniere = editions.reduce<Edition | null>((a, b) => (!a || numero(b) > numero(a) ? b : a), null);
  if (!derniere || !numero(derniere)) return { ...vide, code: "", nom: derniere?.nom ?? "", lieu: derniere?.lieu ?? "" };
  const n = numero(derniere) + 1;
  return { ...vide, code: derniere.code.replace(/\d+$/, String(n)), edition: `${n}ème édition`, nom: derniere.nom, lieu: derniere.lieu };
}
