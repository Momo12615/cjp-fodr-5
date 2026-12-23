/**
 * Affiches « Partenaire » (Flasher → Affiches des partenaires), d'après l'affiche partenaire du
 * FODR-4, avec les informations de l'édition en cours (site.ts) : en-tête CJP / Université de
 * Labé, édition et année, « Partenaire », logo du partenaire, dates, lieu, activités, contacts.
 * Quatre modèles : publication (presque carré, comme l'original) et story claire, plus les deux
 * modèles « J'y serai ! » (FODR-5 Nature, Charte CJP) où le logo prend la place de la photo et le
 * bandeau porte le titre. Dessinées dans le navigateur.
 */

export const MODELES_AFFICHE_PARTENAIRE = {
  publication: { nom: "Publication", detail: "1200 × 1012 · Facebook, WhatsApp", largeur: 1200, hauteur: 1012 },
  story: { nom: "Story claire", detail: "1080 × 1920 · blanc et orange", largeur: 1080, hauteur: 1920 },
  fodr5: { nom: "FODR-5 Nature", detail: "1080 × 1920 · vert, feuilles-circuits", largeur: 1080, hauteur: 1920 },
  cjp: { nom: "Charte CJP", detail: "1080 × 1920 · noir et orange", largeur: 1080, hauteur: 1920 },
} as const;

export type ModeleAffichePartenaire = keyof typeof MODELES_AFFICHE_PARTENAIRE;

/** Activités du forum imprimées sur l'affiche (les mêmes qu'au FODR-4). */
export const ACTIVITES_FORUM = ["Panels", "Formations", "Hackathon", "Présentation de projets"] as const;

/** Titres proposés au-dessus du logo (le champ reste libre). */
export const TITRES_PARTENAIRE = ["Partenaire", "Partenaire officiel", "Sponsor officiel", "Partenaire technique", "Partenaire média"] as const;

/** Un jour par date de l'événement : « 7 Mai », « 8 Mai » (4 jours au plus). */
export function joursEvenement(debut: string, fin: string): string[] {
  const d = new Date(`${debut}T00:00:00Z`);
  const f = new Date(`${fin}T00:00:00Z`);
  const format = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
  const jours: string[] = [];
  for (let t = d.getTime(); t <= f.getTime() && jours.length < 4; t += 86_400_000) {
    const [jour, mois] = format.format(new Date(t)).split(" ");
    jours.push(`${jour} ${mois.charAt(0).toUpperCase()}${mois.slice(1)}`);
  }
  return jours.length ? jours : [format.format(d)];
}

/** « 5ème édition » + « 2027-05-07 » → « 5ème ÉDITION 2027 ». */
export function titreEdition(edition: string, debut: string): string {
  return `${edition.replace(/édition/i, "ÉDITION")} ${debut.slice(0, 4)}`.trim();
}

/** Nom du fichier téléchargé : « affiche-partenaire-booster-nova-story.png » (rien pour la publication). */
export function nomFichierAffichePartenaire(nom: string, modele: ModeleAffichePartenaire = "publication"): string {
  const slug = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  return `affiche-partenaire-${slug || "partenaire"}${modele === "publication" ? "" : `-${modele}`}.png`;
}

/**
 * Affiche de bienvenue (Flasher → Affiche de bienvenue) : les quatre modèles de l'affiche
 * partenaire ; sur les modèles « J'y serai ! », le logo du CJP prend la place de la photo.
 */
export const MODELES_AFFICHE_BIENVENUE = {
  publication: MODELES_AFFICHE_PARTENAIRE.publication,
  story: MODELES_AFFICHE_PARTENAIRE.story,
  fodr5: MODELES_AFFICHE_PARTENAIRE.fodr5,
  cjp: MODELES_AFFICHE_PARTENAIRE.cjp,
} as const;

export type ModeleAfficheBienvenue = keyof typeof MODELES_AFFICHE_BIENVENUE;

/** « affiche-bienvenue-fodr-5.png », « affiche-bienvenue-fodr-5-story.png » (suffixe du modèle, sauf publication). */
export function nomFichierAfficheBienvenue(code: string, modele: ModeleAfficheBienvenue = "publication"): string {
  const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `affiche-bienvenue${slug ? `-${slug}` : ""}${modele === "publication" ? "" : `-${modele}`}.png`;
}
