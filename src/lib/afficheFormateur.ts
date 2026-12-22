/**
 * Affiches « FORMATION » des formateurs (Flasher → Affiches des formateurs), en deux modèles :
 * paysage CJP (blanc et orange, d'après l'affiche du FODR) et story FODR-5 (le modèle « J'y
 * serai ! » avec le bandeau « FORMATION »). Mêmes informations que l'affiche « J'y serai ! » :
 * édition, forum, thème, dates, lieu, partenaires, site. Dessinées dans le navigateur.
 */

export const MODELES_AFFICHE_FORMATEUR = {
  paysage: { nom: "Paysage CJP", detail: "1200 × 1080 · publication", largeur: 1200, hauteur: 1080 },
  story: { nom: "Story FODR-5", detail: "1080 × 1920 · statut WhatsApp, story", largeur: 1080, hauteur: 1920 },
} as const;

export type ModeleAfficheFormateur = keyof typeof MODELES_AFFICHE_FORMATEUR;

/** Dimensions du modèle paysage. */
export const AFFICHE_FORMATEUR = MODELES_AFFICHE_FORMATEUR.paysage;

export const RECADRAGE_FORMATEUR = { zoomMin: 1, zoomMax: 3 } as const;

/** Rôle imprimé dans la pastille du modèle story. */
export const ROLES_FORMATEUR = ["Formateur", "Formatrice"] as const;

/** Date sans heure (lue en UTC) → « 2027-05-07 », pour datesAffiche. */
export function isoJour(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Nom du fichier téléchargé : « affiche-formation-oumie-yansane-story.png ». */
export function nomFichierAfficheFormateur(nom: string, modele: ModeleAfficheFormateur = "paysage"): string {
  const slug = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  return `affiche-formation-${slug || "formateur"}${modele === "story" ? "-story" : ""}.png`;
}
