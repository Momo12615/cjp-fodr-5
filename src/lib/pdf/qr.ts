import QRCode from "qrcode";
import { rgb, type PDFPage } from "pdf-lib";

const CHEVAUCHEMENT = 0.05;

/**
 * Dessine un QR code vectoriel (net à toutes les tailles, plus léger qu'une image).
 * Coordonnées pdf-lib : (x, y) = coin bas-gauche du carré.
 */
export function dessinerQr(page: PDFPage, contenu: string, x: number, y: number, cote: number): void {
  const { modules } = QRCode.create(contenu, { errorCorrectionLevel: "M" });
  const n = modules.size;
  const m = cote / n;

  for (let ligne = 0; ligne < n; ligne++) {
    // On regroupe les modules noirs consécutifs d'une ligne en un seul rectangle.
    let debut = -1;
    for (let col = 0; col <= n; col++) {
      const noir = col < n && Boolean(modules.get(ligne, col));
      if (noir && debut < 0) debut = col;
      if (!noir && debut >= 0) {
        // Léger chevauchement vertical : évite les fines lignes blanches
        // que certains lecteurs PDF affichent entre deux rangées.
        page.drawRectangle({
          x: x + debut * m,
          y: y + cote - (ligne + 1) * m - CHEVAUCHEMENT,
          width: (col - debut) * m,
          height: m + CHEVAUCHEMENT,
          color: rgb(0, 0, 0),
        });
        debut = -1;
      }
    }
  }
}
