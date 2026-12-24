/**
 * Affiche « J'y serai ! » (onglet Flasher) : rôles, mise en page des textes et de la grille
 * des partenaires. Sans dépendance au navigateur : testable seul. Le dessin est dans
 * src/components/affiche/dessinerAffiche.ts.
 */

import type { Edition } from "./regles-editions";
import { SITE_OFFICIEL } from "./site";

/** Format story (WhatsApp, Instagram, Facebook). */
export const AFFICHE = { largeur: 1080, hauteur: 1920 } as const;

export const ROLES_AFFICHE = {
  PARTICIPANT: { famille: "Participant", libelles: ["Participant", "Participante"] },
  PANELISTE: { famille: "Panéliste", libelles: ["Panéliste"] },
  FORMATEUR: { famille: "Formateur", libelles: ["Formateur", "Formatrice"] },
  ORGANISATEUR: { famille: "Organisation", libelles: ["Organisateur", "Organisatrice"] },
} as const;

export type RoleAffiche = keyof typeof ROLES_AFFICHE;

export function estRoleAffiche(v: string): v is RoleAffiche {
  return Object.hasOwn(ROLES_AFFICHE, v);
}

/** Libellés proposés dans le formulaire (tous, ou ceux du rôle imposé par le lien). */
export function libellesRole(impose: RoleAffiche | null): { role: RoleAffiche; libelle: string }[] {
  const roles = impose ? [impose] : (Object.keys(ROLES_AFFICHE) as RoleAffiche[]);
  return roles.flatMap((role) => ROLES_AFFICHE[role].libelles.map((libelle) => ({ role, libelle })));
}

export const LIMITES_AFFICHE = { nom: 40, profession: 60, theme: 160 } as const;

/** Coupe un texte en lignes d'au plus `largeur` (mesure fournie) ; la dernière ligne finit par « … » si besoin. */
export function couperLignes(texte: string, mesurer: (t: string) => number, largeur: number, lignesMax: number): string[] {
  const mots = texte.trim().split(/\s+/).filter(Boolean);
  const lignes: string[] = [];
  let ligne = "";
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (mesurer(essai) <= largeur || !ligne) ligne = essai;
    else {
      lignes.push(ligne);
      ligne = mot;
    }
  }
  if (ligne) lignes.push(ligne);
  if (lignes.length <= lignesMax) return lignes;
  const gardees = lignes.slice(0, lignesMax);
  let derniere = `${gardees[lignesMax - 1]}…`;
  while (mesurer(derniere) > largeur && derniere.length > 1) derniere = `${derniere.slice(0, -2).trimEnd()}…`;
  gardees[lignesMax - 1] = derniere;
  return gardees;
}

/** Plus grande taille de police (entre min et max) pour que le texte tienne sur une ligne. */
export function tailleQuiTient(mesurerA: (taille: number) => number, largeur: number, max: number, min: number): number {
  for (let t = max; t > min; t -= 2) if (mesurerA(t) <= largeur) return t;
  return min;
}

export type Case = { x: number; y: number; l: number; h: number };

/**
 * Grille des logos des partenaires dans une zone donnée : le nombre de colonnes qui donne les
 * cases les plus grandes (rapport 3:2), lignes centrées.
 */
export function grillePartenaires(n: number, zone: Case, ecart = 14): Case[] {
  if (n <= 0) return [];
  let meilleure = { colonnes: 1, l: 0, h: 0 };
  for (let colonnes = 1; colonnes <= Math.min(n, 10); colonnes++) {
    const lignes = Math.ceil(n / colonnes);
    const lMax = (zone.l - ecart * (colonnes - 1)) / colonnes;
    const hMax = (zone.h - ecart * (lignes - 1)) / lignes;
    const l = Math.min(lMax, hMax * 1.5, 240);
    if (l > meilleure.l) meilleure = { colonnes, l, h: l / 1.5 };
  }
  const { colonnes, l, h } = meilleure;
  const lignes = Math.ceil(n / colonnes);
  const hauteurTotale = lignes * h + (lignes - 1) * ecart;
  const y0 = zone.y + (zone.h - hauteurTotale) / 2;
  const cases: Case[] = [];
  for (let i = 0; i < n; i++) {
    const ligne = Math.floor(i / colonnes);
    const dansLigne = Math.min(colonnes, n - ligne * colonnes);
    const largeurLigne = dansLigne * l + (dansLigne - 1) * ecart;
    const x0 = zone.x + (zone.l - largeurLigne) / 2;
    cases.push({ x: x0 + (i % colonnes) * (l + ecart), y: y0 + ligne * (h + ecart), l, h });
  }
  return cases;
}

/** Nom de fichier de l'affiche téléchargée : « affiche-fodr-5-mamadou-diallo.png ». */
export function nomFichierAffiche(code: string, nom: string): string {
  const lisible = `affiche-${code}-${nom}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${lisible.slice(0, 80)}.png`;
}

/** Message de partage d'un lien Flasher. */
export function messageAffiche(url: string, evenement: { code: string; periode: string; lieu: string }): string {
  return `Crée ton affiche « J'y serai ! » pour le ${evenement.code} (${evenement.periode}, ${evenement.lieu}) et partage-la :\n${url}`;
}

/** Modèles d'affiche (même format, mêmes champs). */
export const MODELES_AFFICHE = {
  fodr5: { nom: "FODR-5 Nature", description: "Vert profond, feuilles-circuits, photo ronde" },
  cjp: { nom: "Charte CJP", description: "Noir et orange, circuits, grand titre" },
  magazine: { nom: "Magazine", description: "Clair, photo pleine largeur, sobre" },
} as const;

export type ModeleAffiche = keyof typeof MODELES_AFFICHE;
export const MODELE_AFFICHE_PAR_DEFAUT: ModeleAffiche = "fodr5";

export function estModeleAffiche(v: string): v is ModeleAffiche {
  return Object.hasOwn(MODELES_AFFICHE, v);
}

/** Zone de la photo (rectangle englobant ; `cercle` : disque inscrit). */
export type ZonePhoto = { forme: "cercle" | "rectangle"; x: number; y: number; l: number; h: number };

/**
 * Au-delà de ce nombre de partenaires visibles, mise en page compacte : photo et titres
 * réduits pour que la grille des logos garde une taille lisible (40 logos et plus).
 */
export const SEUIL_COMPACT = 16;

export function estCompact(nPartenaires: number): boolean {
  return nPartenaires > SEUIL_COMPACT;
}

const ZONES_PHOTO: Record<"normale" | "compacte", Record<ModeleAffiche, ZonePhoto>> = {
  normale: {
    fodr5: { forme: "cercle", x: 290, y: 570, l: 500, h: 500 },
    cjp: { forme: "rectangle", x: 280, y: 534, l: 520, h: 520 },
    magazine: { forme: "rectangle", x: 0, y: 0, l: 1080, h: 1000 },
  },
  compacte: {
    fodr5: { forme: "cercle", x: 350, y: 450, l: 380, h: 380 },
    cjp: { forme: "rectangle", x: 340, y: 496, l: 400, h: 400 },
    magazine: { forme: "rectangle", x: 0, y: 0, l: 1080, h: 760 },
  },
};

/** Zone de la photo d'un modèle, selon le nombre de partenaires affichés. */
export function zonePhoto(modele: ModeleAffiche, nPartenaires: number): ZonePhoto {
  return ZONES_PHOTO[estCompact(nPartenaires) ? "compacte" : "normale"][modele];
}

/** Le point (coordonnées de l'affiche) est-il sur la photo ? */
export function dansZonePhoto(z: ZonePhoto, x: number, y: number): boolean {
  if (z.forme === "cercle") return Math.hypot(x - (z.x + z.l / 2), y - (z.y + z.h / 2)) <= z.l / 2;
  return x >= z.x && x <= z.x + z.l && y >= z.y && y <= z.y + z.h;
}

export type Recadrage = { zoom: number; dx: number; dy: number };

/** Zoom : 1 = la photo remplit juste la zone ; en dessous, on voit toute la photo (fond flouté autour). */
export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 4;

/**
 * Photo « couvrant » la zone : échelle et décalage bornés pour qu'aucun vide n'apparaisse.
 * `dx`/`dy` : décalage du centre de l'image par rapport au centre de la zone (pixels de l'affiche).
 */
export function placerPhoto(image: { largeur: number; hauteur: number }, r: Recadrage, zone: { l: number; h: number }) {
  const zoom = Math.min(Math.max(r.zoom, ZOOM_MIN), ZOOM_MAX);
  const echelle = Math.max(zone.l / image.largeur, zone.h / image.hauteur) * zoom;
  const l = image.largeur * echelle;
  const h = image.hauteur * echelle;
  // Plus grande que la zone : pas de vide sur les bords ; plus petite : elle reste dans la zone
  const maxX = Math.abs(l - zone.l) / 2;
  const maxY = Math.abs(h - zone.h) / 2;
  const dx = Math.min(Math.max(r.dx, -maxX), maxX);
  const dy = Math.min(Math.max(r.dy, -maxY), maxY);
  return { zoom, dx, dy, l, h };
}

/** Dates de l'affiche : « Vendredi 7 – samedi 8 » et « mai 2027 » (jours civils, UTC). */
export function datesAffiche(debut: string, fin: string): { jours: string; mois: string } {
  const d = new Date(`${debut}T00:00:00Z`);
  const f = new Date(`${fin}T00:00:00Z`);
  const jour = (x: Date) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", timeZone: "UTC" }).format(x);
  const mois = (x: Date) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(x);
  const memeMois = mois(d) === mois(f);
  const debutTexte = memeMois ? jour(d) : `${jour(d)} ${new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(d)}`;
  const jours = d.getTime() === f.getTime() ? jour(d) : `${debutTexte} – ${jour(f)}`;
  return { jours: jours.charAt(0).toUpperCase() + jours.slice(1), mois: mois(f) };
}

/** Textes de l'événement imprimés sur l'affiche. */
export function evenementAffiche(forum: Edition) {
  const { jours, mois } = datesAffiche(forum.debut, forum.fin);
  return {
    code: forum.code,
    edition: forum.edition,
    nom: forum.nom,
    theme: forum.theme,
    jours,
    mois,
    lieu: forum.lieu,
    site: SITE_OFFICIEL.replace(/^https?:\/\//, "").replace(/\/+$/, ""),
  };
}
