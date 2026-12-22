/**
 * Modèles de certificat disponibles. Pour en ajouter un : déposer le PDF vierge (et sa
 * miniature) dans `assets/modele/`, l'ajouter ici et dans `cheminModele` / `cheminMiniature`
 * (ressources.ts). Les modèles « cjp » et « fodr5 » sont construits par les scripts
 * scripts/construire-modele-*.ts. Tous partagent la même mise en page verticale (GABARIT
 * de genererCertificat.ts).
 */
type Modele = {
  nom: string;
  description: string;
  /** Décalage horizontal (pt) de l'axe du texte et du QR code par rapport au GABARIT. */
  decalageX: number;
  /**
   * Modèle propre à une édition (ex. « FODR-5 ») : il ne s'applique qu'aux certificats des
   * formations de cette édition ; les autres reçoivent le modèle par défaut.
   */
  edition: string | null;
  /**
   * Polices et couleurs du texte imprimé : « classique » (Playfair Display + Liberation Sans,
   * comme l'ancien générateur) ou « outfit » (charte CJP : Outfit ExtraBold pour le nom,
   * Regular pour le texte, SemiBold en couleur pour le nom et la formation dans la phrase).
   */
  typographie: "classique" | "outfit";
  /** Couleurs (RVB 0–1) : nom du participant et mots mis en avant dans la phrase. */
  couleurNom: readonly [number, number, number];
  couleurAccent: readonly [number, number, number];
};

export const MODELES = {
  classique: {
    nom: "Classique CJP",
    description: "Université de Labé, logo du CJP, signatures du Président et du Chef de département.",
    decalageX: 0,
    edition: null,
    typographie: "classique",
    couleurNom: [0, 0, 0],
    couleurAccent: [0, 0, 0],
  },
  cjp: {
    nom: "Charte CJP",
    description: "Noir et orange, police Outfit, motif circuit du site ; mêmes logos et signatures officiels.",
    // Cadre de 76 à 822 pt (bandeau noir à gauche) : axe à 449 pt au lieu de 424.
    decalageX: 25,
    edition: null,
    typographie: "outfit",
    // Noir de la charte ; orange un peu assombri pour rester lisible sur fond blanc
    couleurNom: [0.067, 0.067, 0.067],
    couleurAccent: [0.878, 0.482, 0],
  },
  fodr5: {
    nom: "FODR-5 · IA & Développement durable",
    description:
      "Thème de l'édition : feuille-circuit, réseau de neurones, vagues et sceau FODR-5 ; orange et noir de la charte CJP, touches de vert, mêmes logos et signatures.",
    decalageX: 0,
    edition: "FODR-5",
    typographie: "outfit",
    // Charte CJP : nom en noir, mots mis en avant en orange (assombri pour la lisibilité)
    couleurNom: [0.067, 0.067, 0.067],
    couleurAccent: [0.878, 0.482, 0],
  },
} as const satisfies Record<string, Modele>;

export type IdModele = keyof typeof MODELES;

export const MODELE_PAR_DEFAUT: IdModele = "classique";

export function estModele(id: string): id is IdModele {
  return Object.hasOwn(MODELES, id);
}

/**
 * Modèle réellement utilisé pour un certificat : le modèle choisi, sauf s'il est réservé à
 * une autre édition (un certificat FODR-4 ne porte pas le thème du FODR-5).
 */
export function modelePour(choisi: IdModele, evenement: string | null | undefined): IdModele {
  const edition: string | null = MODELES[choisi].edition;
  if (edition && edition !== (evenement ?? "").trim()) return MODELE_PAR_DEFAUT;
  return choisi;
}
