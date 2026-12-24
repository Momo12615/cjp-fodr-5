/** Règles des fiches panélistes, communes aux formulaires (navigateur) et aux actions (serveur). */
import { normaliserTelephone } from "./telephone";

export const LIMITES_PANELISTE = { nom: 80, fonction: 80, bio: 220, email: 120 } as const;

export type SaisiePaneliste = {
  nom: string;
  panel: string;
  fonction: string;
  bio: string;
  telephone: string;
  email: string;
  moderateur: boolean;
  visible: boolean;
};
export type ErreursPaneliste = Partial<Record<"nom" | "panel" | "fonction" | "bio" | "telephone" | "email" | "photo" | "general", string>>;

/**
 * `panels` : intitulés acceptés (ceux de l'édition, et celui déjà enregistré pour une modification).
 * `telephoneObligatoire` : formulaire public (sinon le CJP ne pourrait pas joindre la personne).
 */
export function validerPaneliste(s: SaisiePaneliste, panels: readonly string[], telephoneObligatoire = false): ErreursPaneliste {
  const erreurs: ErreursPaneliste = {};
  const L = LIMITES_PANELISTE;
  if (s.nom.length < 2) erreurs.nom = "Le nom est obligatoire.";
  else if (s.nom.length > L.nom) erreurs.nom = `${L.nom} caractères au plus.`;
  if (!panels.includes(s.panel)) erreurs.panel = "Choisissez le panel.";
  if (s.fonction.length > L.fonction) erreurs.fonction = `${L.fonction} caractères au plus.`;
  if (s.bio.length > L.bio) erreurs.bio = `${L.bio} caractères au plus.`;
  if (s.telephone ? !normaliserTelephone(s.telephone) : telephoneObligatoire) {
    erreurs.telephone = s.telephone ? "Numéro invalide (ex. 620 12 34 56 ou +224 620 12 34 56)." : "Le téléphone est obligatoire.";
  }
  if (s.email && (s.email.length > L.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email))) erreurs.email = "Adresse e-mail invalide.";
  return erreurs;
}

/** Saisie des champs texte d'un formulaire (admin ou public). */
export function lireSaisiePaneliste(formData: FormData): SaisiePaneliste {
  const lire = (cle: string) => String(formData.get(cle) ?? "").trim().replace(/\s+/g, " ");
  return {
    nom: lire("nom"),
    panel: String(formData.get("panel") ?? ""),
    fonction: lire("fonction"),
    bio: lire("bio"),
    telephone: lire("telephone"),
    email: lire("email").toLowerCase(),
    moderateur: formData.get("moderateur") === "on",
    visible: formData.get("visible") === "on",
  };
}

/** Champs à enregistrer (saisie déjà validée). */
export function donneesPaneliste(s: SaisiePaneliste) {
  return {
    nom: s.nom,
    panel: s.panel,
    fonction: s.fonction || null,
    bio: s.bio || null,
    telephone: s.telephone ? normaliserTelephone(s.telephone) : null,
    email: s.email || null,
    moderateur: s.moderateur,
    visible: s.visible,
  };
}

export type GroupePanel<T> = { evenement: string; panel: string; membres: T[] };

/**
 * Regroupe par édition et par panel, sans changer l'ordre des membres : l'édition en cours d'abord,
 * dans l'ordre de ses panels (un intitulé retiré du programme passe à la fin), puis les autres éditions.
 */
export function grouperParPanel<T extends { evenement: string; panel: string }>(
  liste: T[],
  edition: { code: string; panels: readonly string[] },
): GroupePanel<T>[] {
  const groupes = new Map<string, GroupePanel<T>>();
  for (const p of liste) {
    const cle = JSON.stringify([p.evenement, p.panel]);
    const g = groupes.get(cle);
    if (g) g.membres.push(p);
    else groupes.set(cle, { evenement: p.evenement, panel: p.panel, membres: [p] });
  }
  const rang = (panel: string) => {
    const i = edition.panels.indexOf(panel);
    return i < 0 ? edition.panels.length : i;
  };
  return [...groupes.values()].sort((a, b) => {
    const autreA = Number(a.evenement !== edition.code);
    const autreB = Number(b.evenement !== edition.code);
    return autreA - autreB || b.evenement.localeCompare(a.evenement, "fr", { numeric: true }) || rang(a.panel) - rang(b.panel);
  });
}
