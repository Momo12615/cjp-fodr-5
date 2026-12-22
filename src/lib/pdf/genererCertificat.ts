/**
 * Moteur de génération des certificats (portage de generate.py).
 *
 * Le PDF est entièrement reconstruit à partir des données : rien n'est stocké,
 * le même certificat donne toujours le même rendu.
 */
import { degrees, PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

import { formaterPeriode } from "../dates";
import { dessinerQr } from "./qr";
import { MODELES, type IdModele } from "./modeles";
import { chargerRessources } from "./ressources";
import { ajusterNom, ajusterParagraphe, largeurLigne, type Mesureur, type Segment } from "./miseEnPage";

export type DonneesCertificat = {
  /** Nom tel qu'il doit être imprimé (déjà mis en forme, cf. formaterNom). */
  nom: string;
  /** Intitulé officiel de la formation. */
  formation: string;
  dateDebut: Date;
  dateFin: Date;
  /** Ex. « FODR-4 » ; facultatif. */
  evenement?: string | null;
  /** Code unique imprimé sous le QR code, ex. « CJP-26-7K3Q9X ». */
  code: string;
  /** Adresse encodée dans le QR code (page de vérification). */
  urlVerification: string;
  /** Date de délivrance, enregistrée dans les métadonnées du PDF. */
  delivreLe?: Date;
  /** Modèle de fond (par défaut : classique). */
  modele?: IdModele;
  /** Texte en filigrane, en travers de la page (aperçus : le document ne peut pas passer pour un vrai). */
  filigrane?: string;
};

export type RapportMiseEnPage = {
  tailleNom: number;
  lignesNom: number;
  tailleTexte: number;
  lignesTexte: number;
  /** Vrai si le texte dépasse malgré la réduction : à signaler à l'administrateur. */
  deborde: boolean;
};

/** Organisme qui délivre le certificat. */
export const ORGANISME = "C.J.P";

/**
 * Positions sur le modèle (page A4 paysage de 841,92 × 595,32 pt).
 * Les ordonnées sont mesurées depuis le HAUT de la page, comme dans generate.py ;
 * la conversion vers pdf-lib (origine en bas) est faite au moment du dessin.
 */
export const GABARIT = {
  centreX: 424,
  nom: {
    ligneDeBase: 305,
    tailleMax: 55,
    tailleMin: 34,
    tailleMaxDeuxLignes: 32,
    tailleMinDeuxLignes: 22,
    // Lignes de base quand le nom est sur deux lignes (entre « De formation » et le trait orange).
    lignesDeBaseDeuxLignes: [282, 314] as const,
    largeurMax: 700,
  },
  texte: {
    premiereLigneDeBase: 350,
    tailleMax: 15.96,
    tailleMin: 12,
    largeurMax: 670,
    lignesMax: 4, // au-delà, le texte touche les signatures
    interligne: 20 / 15.96, // rapport interligne / taille de l'ancien générateur
  },
  qr: {
    // Emplacement de l'ancien QR code fixe (effacé du modèle vierge).
    x: 309.5,
    haut: 436.1,
    cote: 82,
    tailleCode: 7,
    ligneDeBaseCode: 528,
  },
} as const;

/** Espace insécable : colle les guillemets « » au titre de la formation. */
const INSECABLE = "\u00A0";
const NOIR = rgb(0, 0, 0);
const GRIS = rgb(0.35, 0.35, 0.35);

function nettoyer(texte: string): string {
  return texte.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Texte du certificat, découpé en segments (le nom et la formation en italique). */
export function construireParagraphe(d: Pick<DonneesCertificat, "nom" | "formation" | "dateDebut" | "dateFin" | "evenement">): Segment[] {
  const evenement = d.evenement ? nettoyer(d.evenement) : "";
  const nom = nettoyer(d.nom);
  // « qu’Abdoulaye » mais « que Baba » (le h n'est pas élidé : h aspiré ou muet, on ne peut pas savoir).
  const que = /^[aeiouyàâäéèêëîïôöùûü]/i.test(nom) ? "qu’" : "que ";
  // La période ne doit pas être coupée en fin de ligne (« 16 mai | 2026 »).
  const periode = formaterPeriode(d.dateDebut, d.dateFin).replaceAll(" ", INSECABLE);
  return [
    { texte: `Nous, ${ORGANISME}, certifions ${que}`, italique: false },
    { texte: nom, italique: true },
    { texte: ` a suivi et complété avec succès la formation intitulée «${INSECABLE}`, italique: false },
    { texte: nettoyer(d.formation), italique: true },
    {
      texte: `${INSECABLE}», qui s’est déroulée ${periode}${evenement ? ` lors du ${evenement}` : ""}.`,
      italique: false,
    },
  ];
}

function dessinerCentre(
  page: PDFPage,
  texte: string,
  police: PDFFont,
  taille: number,
  yHaut: number,
  hauteurPage: number,
  centreX: number,
  couleur = NOIR,
) {
  const largeur = police.widthOfTextAtSize(texte, taille);
  page.drawText(texte, {
    x: centreX - largeur / 2,
    y: hauteurPage - yHaut,
    size: taille,
    font: police,
    color: couleur,
  });
}

export async function genererCertificat(
  d: DonneesCertificat,
): Promise<{ pdf: Uint8Array; rapport: RapportMiseEnPage }> {
  const nom = nettoyer(d.nom);
  const formation = nettoyer(d.formation);
  if (!nom) throw new Error("Le nom est vide");
  if (!formation) throw new Error("L’intitulé de la formation est vide");

  const ressources = await chargerRessources(d.modele);
  const doc = await PDFDocument.load(ressources.modele);
  doc.registerFontkit(fontkit);

  const [policeNom, policeTexte, policeItalique] = await Promise.all([
    doc.embedFont(ressources.policeNom, { subset: true }),
    doc.embedFont(ressources.policeTexte, { subset: true }),
    doc.embedFont(ressources.policeItalique, { subset: true }),
  ]);

  const page = doc.getPage(0);
  const hauteur = page.getHeight();
  // Axe du texte et QR code décalés selon le modèle (même gabarit vertical pour tous).
  const modele = MODELES[d.modele ?? "classique"];
  const decalage = modele.decalageX;
  const [rn, vn, bn] = modele.couleurNom;
  const [ra, va, ba] = modele.couleurAccent;
  const couleurNom = rgb(rn, vn, bn);
  const couleurAccent = rgb(ra, va, ba);
  const centreX = GABARIT.centreX + decalage;

  // 1. Nom du participant
  const nomAjuste = ajusterNom(nom, (t, taille) => policeNom.widthOfTextAtSize(t, taille), GABARIT.nom);
  const lignesDeBaseNom = nomAjuste.lignes.length === 1 ? [GABARIT.nom.ligneDeBase] : GABARIT.nom.lignesDeBaseDeuxLignes;
  nomAjuste.lignes.forEach((ligne, i) => {
    dessinerCentre(page, ligne, policeNom, nomAjuste.taille, lignesDeBaseNom[i], hauteur, centreX, couleurNom);
  });

  // 2. Paragraphe
  const mesurer: Mesureur = (t, italique, taille) =>
    (italique ? policeItalique : policeTexte).widthOfTextAtSize(t, taille);
  const paragraphe = ajusterParagraphe(construireParagraphe({ ...d, nom, formation }), mesurer, GABARIT.texte);
  const interligne = paragraphe.taille * GABARIT.texte.interligne;

  paragraphe.lignes.forEach((ligne, i) => {
    let x = centreX - largeurLigne(ligne, mesurer, paragraphe.taille) / 2;
    const y = hauteur - (GABARIT.texte.premiereLigneDeBase + i * interligne);
    for (const seg of ligne) {
      const police = seg.italique ? policeItalique : policeTexte;
      page.drawText(seg.texte, { x, y, size: paragraphe.taille, font: police, color: seg.italique ? couleurAccent : NOIR });
      x += mesurer(seg.texte, seg.italique, paragraphe.taille);
    }
  });

  // 3. QR code de vérification + code lisible en dessous
  const { qr } = GABARIT;
  const qrX = qr.x + decalage;
  dessinerQr(page, d.urlVerification, qrX, hauteur - qr.haut - qr.cote, qr.cote);
  const largeurCode = policeTexte.widthOfTextAtSize(d.code, qr.tailleCode);
  page.drawText(d.code, {
    x: qrX + qr.cote / 2 - largeurCode / 2,
    y: hauteur - qr.ligneDeBaseCode,
    size: qr.tailleCode,
    font: policeTexte,
    color: GRIS,
  });

  // 4. Filigrane éventuel, par-dessus tout le reste
  if (d.filigrane) {
    const taille = 120;
    const largeur = policeNom.widthOfTextAtSize(d.filigrane, taille);
    const angle = (Math.atan2(hauteur, page.getWidth()) * 180) / Math.PI;
    const rad = (angle * Math.PI) / 180;
    // Centre du texte au centre de la page, le long de la diagonale.
    const x = page.getWidth() / 2 - (Math.cos(rad) * largeur) / 2 + (Math.sin(rad) * taille * 0.35);
    const y = hauteur / 2 - (Math.sin(rad) * largeur) / 2 - (Math.cos(rad) * taille * 0.35);
    page.drawText(d.filigrane, {
      x,
      y,
      size: taille,
      font: policeNom,
      color: rgb(0.85, 0.1, 0.1),
      opacity: 0.18,
      rotate: degrees(angle),
    });
  }

  // 5. Métadonnées
  const delivreLe = d.delivreLe ?? new Date();
  doc.setTitle(`Certificat de formation – ${nom}`);
  doc.setAuthor(ORGANISME);
  doc.setSubject(formation);
  doc.setKeywords([d.code]);
  doc.setCreator("Plateforme des certificats C.J.P");
  doc.setProducer("Plateforme des certificats C.J.P");
  doc.setCreationDate(delivreLe);
  doc.setModificationDate(delivreLe);

  return {
    pdf: await doc.save(),
    rapport: {
      tailleNom: nomAjuste.taille,
      lignesNom: nomAjuste.lignes.length,
      tailleTexte: paragraphe.taille,
      lignesTexte: paragraphe.lignes.length,
      deborde: nomAjuste.deborde || paragraphe.deborde,
    },
  };
}
