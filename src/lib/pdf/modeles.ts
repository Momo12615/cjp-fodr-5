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
};

export const MODELES = {
  classique: {
    nom: "Classique CJP",
    description: "Université de Labé, logo du CJP, signatures du Président et du Chef de département.",
    decalageX: 0,
    edition: null,
  },
  cjp: {
    nom: "Charte CJP",
    description: "Noir et orange, police Outfit, motif circuit du site ; mêmes logos et signatures officiels.",
    // Cadre de 76 à 822 pt (bandeau noir à gauche) : axe à 449 pt au lieu de 424.
    decalageX: 25,
    edition: null,
  },
  fodr5: {
    nom: "FODR-5 · IA & Développement durable",
    description:
      "Thème de l'édition : feuille-circuit, réseau de neurones, vagues et sceau FODR-5 ; vert et orange, mêmes logos et signatures.",
    decalageX: 0,
    edition: "FODR-5",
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
