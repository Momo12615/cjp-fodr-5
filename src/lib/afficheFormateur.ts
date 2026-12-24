/**
 * Affiches « FORMATION » des formateurs (Flasher → Affiches des formateurs), en deux modèles :
 * paysage CJP (blanc et orange, d'après l'affiche du FODR) et story FODR-5 (le modèle « J'y
 * serai ! » avec le bandeau « FORMATION »). Mêmes informations que l'affiche « J'y serai ! » :
 * édition, forum, thème, dates, lieu, partenaires, site. Dessinées dans le navigateur.
 * Les affiches « PANEL » des panélistes ont les mêmes modèles, avec d'autres textes (TYPES_AFFICHE).
 */

export const MODELES_AFFICHE_FORMATEUR = {
  paysage: { nom: "Paysage CJP", detail: "1200 × 1080 · publication", largeur: 1200, hauteur: 1080 },
  story: { nom: "Story FODR-5", detail: "1080 × 1920 · statut WhatsApp, story", largeur: 1080, hauteur: 1920 },
} as const;

export type ModeleAfficheFormateur = keyof typeof MODELES_AFFICHE_FORMATEUR;

/** Dimensions du modèle paysage. */
export const AFFICHE_FORMATEUR = MODELES_AFFICHE_FORMATEUR.paysage;

export const RECADRAGE_FORMATEUR = { zoomMin: 1, zoomMax: 3 } as const;

type TypeAfficheTextes = {
  /** Grand titre (paysage) et bandeau (story) */
  titre: string;
  /** Au-dessus du thème, à droite de la photo (paysage) */
  libelleTheme: string;
  /** Devant le thème, sous le rôle (story) */
  libellePanel: string;
  /** Rôles proposés pour la pastille (story) */
  roles: readonly string[];
  nomParDefaut: string;
  libelleChoix: string;
  libelleChampTheme: string;
  sansPhoto: string;
  onglet: string;
  prefixeFichier: string;
  fichierParDefaut: string;
};

/** Textes propres à chaque sorte d'intervenant. */
export const TYPES_AFFICHE = {
  formateur: {
    titre: "FORMATION",
    libelleTheme: "Thème",
    libellePanel: "Formation",
    roles: ["Formateur", "Formatrice"],
    nomParDefaut: "Nom du formateur",
    libelleChoix: "Formateur et formation",
    libelleChampTheme: "Thème de la formation",
    sansPhoto: "Ce formateur n'a pas de photo",
    onglet: "Formateurs",
    prefixeFichier: "affiche-formation",
    fichierParDefaut: "formateur",
  },
  paneliste: {
    titre: "PANEL",
    libelleTheme: "Panel",
    libellePanel: "Panel",
    roles: ["Panéliste", "Modérateur", "Modératrice"],
    nomParDefaut: "Nom du panéliste",
    libelleChoix: "Panéliste et panel",
    libelleChampTheme: "Intitulé du panel",
    sansPhoto: "Ce panéliste n'a pas de photo",
    onglet: "Panélistes",
    prefixeFichier: "affiche-panel",
    fichierParDefaut: "paneliste",
  },
} as const satisfies Record<string, TypeAfficheTextes>;

export type TypeAffiche = keyof typeof TYPES_AFFICHE;

/** Date sans heure (lue en UTC) → « 2027-05-07 », pour datesAffiche. */
export function isoJour(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Nom du fichier téléchargé : « affiche-formation-oumie-yansane-story.png ». */
export function nomFichierAfficheFormateur(
  nom: string,
  modele: ModeleAfficheFormateur = "paysage",
  type: TypeAffiche = "formateur",
): string {
  const { prefixeFichier, fichierParDefaut } = TYPES_AFFICHE[type];
  const slug = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  return `${prefixeFichier}-${slug || fichierParDefaut}${modele === "story" ? "-story" : ""}.png`;
}
