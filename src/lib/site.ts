/**
 * Contenu éditable de l'accueil, au même endroit.
 *
 * Règle : une section dont les données sont vides n'est pas affichée. Rien n'est
 * inventé : les textes du CJP sont repris de son site officiel (cjp-front, AboutContent
 * et Footer). Complétez les champs vides quand vous avez l'information.
 */

import type { Edition } from "./regles-editions";
import type { EtapeParcours } from "./regles-parcours";

export type Lien = { libelle: string; url: string };

/** Contacts publics. Laissés vides : rien n'est affiché. */
export const CONTACT = {
  /** Adresse du Département Informatique de l'Université de Labé (CJP Magazine). */
  email: "dpt.info@univ-labe.edu.gn",
  /** Format international, ex. « +224 6XX XX XX XX ». */
  telephone: "",
  /** Numéro WhatsApp au format international sans espaces ni « + », ex. « 2246XXXXXXXX ». */
  whatsapp: "",
};

/** Réseaux et liens officiels du CJP (repris du site officiel). */
export const RESEAUX: Lien[] = [{ libelle: "Facebook", url: "https://www.facebook.com/people/CJP/100094786840780/" }];

/** Adresse du site officiel du CJP, affichée dans le pied de page si renseignée. */
export const SITE_OFFICIEL = "https://www.club-jp.com";

/** Hébergeur, pour la page « Mentions et confidentialité » (à renseigner au déploiement). */
export const HEBERGEUR = "";

/**
 * Édition FODR-5. Les éditions se gèrent dans Administration → Éditions (src/lib/editions.ts) : ces
 * valeurs ne servent que de secours (base indisponible, aucune édition choisie) et au script du
 * modèle de certificat FODR-5. Nom, thème et panels : banderole du forum et CJP Magazine 2023–2026.
 */
export const EVENEMENT: Edition = {
  code: "FODR-5",
  edition: "5ème édition",
  nom: "Forum du Développement Web et Réseaux",
  theme: "IA – Développement durable",
  sousTheme:
    "Protection de l'environnement et développement socio-économique en Afrique à l'ère de l'IA et du changement climatique",
  panels: [
    "L'IA, les ressources en eau et le changement climatique",
    "De l'IA à l'impact : transformer l'agriculture, le commerce et l'environnement en Guinée",
    "Connecter sans épuiser : télécommunications, IA et empreinte environnementale en Guinée",
  ],
  /** Dates (jour civil, heure de Guinée = UTC). */
  debut: "2027-05-07",
  fin: "2027-05-08",
  lieu: "Université de Labé",
};

/** Contacts imprimés par défaut sur les affiches des partenaires (modifiables dans l'éditeur). */
export const CONTACTS_AFFICHE = {
  email: "tibousow@gmail.com",
  telephone: "+224 622 29 43 67",
};

/**
 * Départements proposés dans les formulaires d'inscription. Liste de départ d'après les
 * licences des trois facultés de l'Université de Labé (Sciences et Techniques ; Lettres et
 * Sciences Humaines ; Sciences Administratives et de Gestion) : à vérifier et compléter.
 * « Autre » reste toujours en dernier.
 */
export const DEPARTEMENTS = [
  "Informatique",
  "MIAGE",
  "Mathématiques",
  "Biologie",
  "Sociologie",
  "Anglais",
  "Arabe",
  "Lettres modernes",
  "Administration publique",
  "Économie",
  "Gestion",
  "Autre",
] as const;

/** Galerie de l'édition précédente : toutes les images du dossier public/fodr-4 (doublons écartés). */
export const EDITION_PRECEDENTE = { code: "FODR-4", nom: "4ème édition du Forum du Développement Web et Réseaux" };

/** Phrase affichée sous le titre de la section partenaires (CJP Magazine). */
export const PARTENAIRES_TEXTE =
  "22 partenaires pour la 4ème édition : entreprises, institutions et organisations, aux côtés du club depuis 2023.";

export const SLOGAN = "Le meilleur moyen de prédire l'avenir est de l'inventer.";

export const MISSION =
  "Le CJP a été créé dans le but de promouvoir l'apprentissage continu dans les domaines de la programmation, du développement informatique et des nouvelles technologies au sein de la communauté étudiante.";

/** Ambition du club (CJP Magazine, « Qui sommes-nous »). */
export const AMBITION =
  "Renforcer la formation en informatique, rapprocher l'université des entreprises et faire de Labé un pôle numérique en Guinée.";

/** Ce que le club organise (CJP Magazine). */
export const ACTIVITES = ["Formation", "Panel", "Hackathon", "Présentation de projets", "Partenariat"];

/** Chiffres clés, après le nombre d'éditions compté seul (CJP Magazine, éditorial « Une promesse tenue, mai après mai »). */
export const CHIFFRES_CLES: { valeur: number; prefixe?: string; libelle: string }[] = [
  { valeur: 2329, libelle: "Participants au forum 2026" },
  { valeur: 22, libelle: "Partenaires engagés en 2026" },
  { valeur: 7, prefixe: "×", libelle: "Stages obtenus en trois ans" },
];

export type Photo = { image: string; alt: string; largeur: number; hauteur: number };

/**
 * Éditions d'avant la plateforme, de la conférence fondatrice à FODR-4 (CJP Magazine). Les suivantes
 * s'ajoutent seules à « Notre parcours » d'après l'onglet Éditions (src/lib/parcours.ts).
 */
export const PARCOURS: EtapeParcours[] = [
  {
    code: "FODR-1",
    annee: 2023,
    libelle: "27 mai 2023 · Conférence scientifique",
    theme: "Les technologies émergentes et leurs impacts sur l'économie guinéenne : défis et opportunités pour la jeunesse",
    chiffres: [
      { valeur: 3, libelle: "Projets étudiants présentés" },
      { valeur: 1, libelle: "Conférence fondatrice" },
    ],
    citation: {
      texte: "Il faut se baser sur nos réalités locales pour développer des solutions numériques adaptées à notre contexte.",
      auteur: "Dr Mohamed Nassirou DIALLO, Direction de l'Innovation",
    },
    photos: [
      { image: "/images/editions/2023-a.webp", alt: "Photo de groupe des participants de la conférence de 2023", largeur: 600, hauteur: 346 },
      { image: "/images/editions/2023-b.webp", alt: "Intervention au micro pendant la conférence de 2023", largeur: 293, hauteur: 216 },
      { image: "/images/editions/2023-c.webp", alt: "Présentation d'un projet étudiant en 2023", largeur: 293, hauteur: 216 },
    ],
  },
  {
    code: "FODR-2",
    annee: 2024,
    libelle: "2ème édition · 17 — 18 mai 2024",
    theme: "L'entrepreneuriat numérique : initiatives et défis",
    chiffres: [
      { valeur: 613, libelle: "Participants aux formations" },
      { valeur: 12, libelle: "Formations en deux jours" },
    ],
    citation: {
      texte: "La révolution numérique est une occasion unique pour l'Afrique d'affirmer son potentiel.",
      auteur: "M. Alpha Oumar BAH, E-Booster",
    },
    photos: [
      { image: "/images/editions/2024-a.webp", alt: "Photo de groupe de la 2ème édition", largeur: 600, hauteur: 346 },
      { image: "/images/editions/2024-b.webp", alt: "Panel de la 2ème édition", largeur: 293, hauteur: 216 },
      { image: "/images/editions/2024-c.webp", alt: "Exposition de portraits peints pendant la 2ème édition", largeur: 293, hauteur: 216 },
    ],
  },
  {
    code: "FODR-3",
    annee: 2025,
    libelle: "3ème édition · 16 — 17 mai 2025",
    theme: "L'impact de la digitalisation sur l'économie guinéenne : les enjeux de la puissance numérique",
    chiffres: [
      { valeur: 1195, libelle: "Participants aux formations" },
      { valeur: 11, libelle: "Formations en deux jours" },
    ],
    citation: {
      texte: "La donnée constitue désormais la ressource la plus stratégique de l'économie numérique.",
      auteur: "M. Ibrahim DIALLO, Kouma Academy",
    },
    photos: [
      { image: "/images/editions/2025-a.webp", alt: "Le public de la 3ème édition", largeur: 600, hauteur: 346 },
      { image: "/images/editions/2025-b.webp", alt: "Panel de la 3ème édition", largeur: 293, hauteur: 216 },
      { image: "/images/editions/2025-c.webp", alt: "Un intervenant de la 3ème édition", largeur: 293, hauteur: 216 },
    ],
  },
  {
    code: "FODR-4",
    annee: 2026,
    libelle: "4ème édition · 15 — 16 mai 2026",
    theme: "Intelligence artificielle, cybersécurité et souveraineté numérique : enjeux pour une Guinée connectée et résiliente",
    chiffres: [
      { valeur: 2329, libelle: "Participants" },
      { valeur: 3, libelle: "Panels de haut niveau" },
    ],
    citation: { texte: "L'IA est un outil, ni plus ni moins. Bien utilisé, il amplifie les capacités humaines.", auteur: "" },
    photos: [
      { image: "/fodr-4/1797840302718.jpg", alt: "La salle comble de la 4ème édition", largeur: 1070, hauteur: 714 },
      { image: "/fodr-4/1797840319331.jpg", alt: "Remise d'un prix pendant la 4ème édition", largeur: 1070, hauteur: 1101 },
      { image: "/fodr-4/1797840344326.jpg", alt: "Photo de groupe de la 4ème édition", largeur: 1070, hauteur: 503 },
    ],
  },
];

/** Impact sur l'emploi (CJP Magazine, 2023 — 2026). */
export const IMPACT = {
  stagesDebut: { valeur: 15, annee: 2023 },
  stagesFin: { valeur: 108, annee: 2026 },
  croissance: 620,
  devenir: [
    { libelle: "En entreprise", pourcentage: 41 },
    { libelle: "Entrepreneurs", pourcentage: 10 },
    { libelle: "Poursuite d'études", pourcentage: 5 },
    { libelle: "Autres situations", pourcentage: 1 },
    { libelle: "Non renseigné", pourcentage: 43 },
  ],
  note: "Cumul des cohortes C14 à C18 · 37 % des anciens travaillent dans le numérique et les services IT.",
};

/** Projets étudiants présentés au forum 2026 (CJP Magazine). */
export const PROJETS_ETUDIANTS: { nom: string; auteur: string; texte: string; distinction?: string }[] = [
  {
    nom: "SantéLink",
    auteur: "",
    distinction: "Lauréat du hackathon",
    texte: "Une plateforme de gestion médicale, accompagnée par un expert en informatique médicale.",
  },
  {
    nom: "AgriConnect",
    auteur: "M. Abdoulaye DABO",
    texte: "Une marketplace agricole : cultures, vente directe, recommandations par IA et météo.",
  },
  {
    nom: "DME Guinée",
    auteur: "Bakary DIAKITÉ, L3 Informatique",
    texte: "Un dossier médical électronique simple, accessible et sécurisé.",
  },
  { nom: "Freelink", auteur: "M. Joseph MAMY", texte: "Un projet qui illustre la diversité des talents de l'université." },
];

/** Témoignage d'un ancien (forum 2026, CJP Magazine). */
export const TEMOIGNAGE_ALUMNI = {
  citation: "Ce qu'on vit ici, c'est une école de la vie.",
  nom: "Boubacar Biro BALDÉ",
  role: "CEO et cofondateur de Kumi · 4ème promotion",
  contexte:
    "Trois anciens sont revenus raconter Labé et ont pris un engagement : créer une plateforme numérique alumni pour toutes les promotions.",
};

export const OBJECTIFS = [
  {
    titre: "Innovation technologique",
    texte:
      "Un espace où les étudiants peuvent expérimenter, créer et développer des projets novateurs dans le domaine de la technologie.",
  },
  {
    titre: "Apprentissage continu",
    texte:
      "Développer ses compétences en programmation, en développement informatique et en nouvelles technologies.",
  },
  {
    titre: "Compléter l'éducation académique",
    texte: "Des opportunités d'apprentissage pratique, alignées sur les besoins du marché actuel.",
  },
  {
    titre: "Collaboration",
    texte: "Échanger des idées, travailler ensemble sur des projets et renforcer les compétences techniques.",
  },
  {
    titre: "Accessibilité et inclusivité",
    texte: "Des opportunités ouvertes à tous les niveaux de compétence, quel que soit le parcours académique.",
  },
  {
    titre: "Mentorat",
    texte: "Des membres expérimentés guident et conseillent les nouveaux dans leur parcours.",
  },
];

/**
 * Portraits dessinés par les particules de l'accueil (images détourées, fond transparent,
 * dans public/images). `nom` et `role` s'affichent dans la légende pendant leur passage.
 */
export const PORTRAITS: { image: string; nom: string; role: string }[] = [
  { image: "/images/sow.webp", nom: "", role: "" },
  { image: "/images/xhalif.webp", nom: "", role: "" },
];

/** Photos du CJP reprises de son site officiel (section « À propos »). */
export const PHOTOS_CJP: { image: string; alt: string; largeur: number; hauteur: number }[] = [
  { image: "/images/galerie/cjp-1.jpg", alt: "Deux membres du CJP avec leur diplôme de licence", largeur: 900, hauteur: 975 },
  { image: "/images/galerie/cjp-2.jpg", alt: "Quatre membres du CJP avec leurs diplômes", largeur: 900, hauteur: 805 },
];

/** Légende d'un portrait : « Nom · Rôle », ou null si rien n'est renseigné. */
export function legendePortrait(i: number): string | null {
  const p = PORTRAITS[i];
  if (!p) return null;
  const morceaux = [p.nom, p.role].map((s) => s.trim()).filter(Boolean);
  return morceaux.length ? morceaux.join(" · ") : null;
}

export function lienWhatsapp(): string | null {
  return CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, "")}` : null;
}

/**
 * Organigramme du comité (section « Comité d'organisation » de l'accueil). Les membres sont
 * gérés dans Administration → Comité ; devise et valeurs reprises de l'affiche du comité.
 * Laisser vide pour ne pas les afficher.
 */
export const COMITE_DEVISE = "Ensemble, codons l'avenir !";
export const COMITE_VALEURS: { titre: string; texte: string; icone: "engagement" | "collaboration" | "innovation" | "excellence" }[] = [
  { titre: "Engagement", texte: "Travailler avec détermination", icone: "engagement" },
  { titre: "Collaboration", texte: "Avancer ensemble, plus loin", icone: "collaboration" },
  { titre: "Innovation", texte: "Créer, apprendre, progresser", icone: "innovation" },
  { titre: "Excellence", texte: "Viser l'excellence en tout", icone: "excellence" },
];

/**
 * « Nos champions » : membres du CJP distingués à l'ARPT Cyber Challenge 2026
 * (finale nationale des 16 et 17 décembre 2026, organisée par l'ARPT avec SyliSec).
 * RESULTAT_CHAMPIONS : à préciser (ex. « Vainqueurs ») une fois le classement officiel confirmé ;
 * les affiches officielles indiquent « Finaliste ».
 */
export const CONCOURS_CHAMPIONS = {
  nom: "ARPT Cyber Challenge 2026",
  etape: "Finale nationale",
  dates: "16 – 17 décembre 2026",
  organisateur: "ARPT",
  partenaire: "SyliSec",
};
export const RESULTAT_CHAMPIONS = "Finalistes";
export const EQUIPES_CHAMPIONS: { equipe: string; membres: { nom: string; pseudo: string; photo: string }[] }[] = [
  {
    equipe: "SUDO224",
    membres: [
      { nom: "Martin Mapou Kourouma", pseudo: "R8", photo: "/finaliste/936088583_2169095580398044_7400682451875851528_n.jpeg" },
      { nom: "Abdoulaye Dabo", pseudo: "ABD__224", photo: "/finaliste/939743823_1016310301092041_1294863293477932939_n.jpeg" },
    ],
  },
  {
    equipe: "SHERLOCK",
    membres: [
      { nom: "Joseph Mamy", pseudo: "GHOST", photo: "/finaliste/936121893_2144280516448057_5679254726106331215_n.jpeg" },
      { nom: "Bakary Diakite", pseudo: "SHERLOCK", photo: "/finaliste/972103492_1169098895510717_2633621274548429102_n.jpeg" },
    ],
  },
];
