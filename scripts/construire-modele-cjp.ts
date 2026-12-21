/**
 * Construit le modèle « Charte CJP » : assets/modele/certificat-cjp.pdf
 *
 *   npx tsx scripts/construire-modele-cjp.ts
 *
 * Décor aux couleurs du CJP (noir, orange #ff9800, police Outfit, motif « circuit
 * imprimé » du site). Les éléments officiels (logos, signatures, tampon) sont repris
 * en vectoriel du modèle classique, sans son fond.
 *
 * Les zones écrites par le moteur (nom, paragraphe, QR code : GABARIT de
 * src/lib/pdf/genererCertificat.ts) sont laissées libres. Ce modèle décale l'axe de
 * DECALAGE pt (decalageX dans src/lib/pdf/modeles.ts) pour centrer le texte dans le cadre.
 * Ne rien dessiner entre 230 et 420 pt depuis le haut sur toute la largeur du cadre, ni
 * sur le QR code (x 334–417, 436–530 depuis le haut).
 */
import { degrees } from "pdf-lib";

import { elementsOfficiels, enregistrer, GRIS, H, NOIR, nouveauModele, ORANGE, piste as pisteCommune, texteEspace, y, BLANC } from "./outils-modele";

/** Doit être égal à MODELES.cjp.decalageX. */
const DECALAGE = 25;
const AXE = 424 + DECALAGE;
const QR_CENTRE = 309.5 + DECALAGE + 41;

async function main() {
  const { doc, page, polices } = await nouveauModele();
  const { regular, semi, extra } = polices;
  const { universite, logoCjp, president, chef } = await elementsOfficiels(doc);
  const piste = (points: [number, number][], opacite = 0.45) => pisteCommune(page, points, ORANGE, opacite);

  // 2. Bandeau noir à gauche, liseré orange, texte vertical.
  page.drawRectangle({ x: 0, y: 0, width: 58, height: H, color: NOIR });
  page.drawRectangle({ x: 58, y: 0, width: 4, height: H, color: ORANGE });
  const vertical = "CLUB DES JEUNES PROGRAMMEURS  ·  UNIVERSITÉ DE LABÉ";
  const largeurs = [...vertical].map((c) => semi.widthOfTextAtSize(c, 9));
  const total = largeurs.reduce((a, b) => a + b, 0) + 3.2 * (largeurs.length - 1);
  let h = H / 2 + total / 2; // texte de bas en haut, centré verticalement
  [...vertical].forEach((c, i) => {
    page.drawText(c, { x: 33, y: y(h), size: 9, font: semi, color: BLANC, opacity: 0.75, rotate: degrees(90) });
    h -= largeurs[i] + 3.2;
  });
  // Petites pastilles orange en haut et en bas du bandeau
  for (const hp of [40, H - 40]) page.drawCircle({ x: 29, y: y(hp), size: 3.2, color: ORANGE });

  // 3. Cadre fin et coins orange
  page.drawRectangle({ x: 76, y: y(575), width: 822 - 76, height: 555, borderColor: NOIR, borderWidth: 0.8 });
  const coin = (cx: number, ch: number, sx: number, sh: number) => {
    page.drawLine({ start: { x: cx, y: y(ch) }, end: { x: cx + sx * 34, y: y(ch) }, thickness: 3, color: ORANGE });
    page.drawLine({ start: { x: cx, y: y(ch) }, end: { x: cx, y: y(ch + sh * 34) }, thickness: 3, color: ORANGE });
  };
  coin(76, 20, 1, 1);
  coin(822, 20, -1, 1);
  coin(76, 575, 1, -1);
  coin(822, 575, -1, -1);

  // 4. Motif « circuit » (comme le fond des pages du site), loin des zones de texte
  piste([[822, 160], [800, 160], [790, 170], [790, 230]]);
  piste([[822, 190], [812, 190], [812, 255]]);
  piste([[822, 330], [798, 330], [788, 340], [788, 400]], 0.3);
  piste([[822, 470], [790, 470], [770, 490], [740, 490]]);
  piste([[822, 505], [760, 505], [748, 517], [748, 550]], 0.3);
  piste([[600, 20], [600, 42], [612, 54], [660, 54]], 0.35);
  piste([[250, 20], [250, 36], [238, 48], [200, 48]], 0.3);

  // 5. Logos
  page.drawPage(universite, { x: 100, y: y(54 + 36) });
  page.drawPage(logoCjp, { x: 712, y: y(36 + 84) });

  // 6. Titre
  texteEspace(page, "CERTIFICAT", { police: extra, taille: 50, espace: 9, ligne: 168, cx: AXE, couleur: NOIR });
  const sous = texteEspace(page, "DE FORMATION", { police: semi, taille: 13, espace: 6.5, ligne: 198, cx: AXE, couleur: ORANGE });
  for (const sens of [-1, 1]) {
    const depart = AXE + sens * (sous / 2 + 14);
    page.drawLine({ start: { x: depart, y: y(193.5) }, end: { x: depart + sens * 36, y: y(193.5) }, thickness: 1.4, color: ORANGE });
  }

  // 7. Trait sous le nom (entre le nom et le paragraphe)
  page.drawLine({ start: { x: AXE - 175, y: y(327) }, end: { x: AXE + 175, y: y(327) }, thickness: 2, color: ORANGE });
  // Losange noir au milieu du trait
  page.drawRectangle({ x: AXE, y: y(327) - 5.66, width: 8, height: 8, color: NOIR, rotate: degrees(45) });

  // 8. Signatures (le QR code, dessiné par le moteur, est entre les deux)
  page.drawPage(president, { x: 130, y: y(438 + 98) });
  page.drawPage(chef, { x: 590, y: y(432 + 115) });

  // 9. Mention sous le QR code
  const mention = "Scannez pour vérifier l'authenticité";
  page.drawText(mention, { x: QR_CENTRE - regular.widthOfTextAtSize(mention, 7) / 2, y: y(545), size: 7, font: regular, color: GRIS });

  await enregistrer(doc, "Charte CJP", "certificat-cjp.pdf");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
