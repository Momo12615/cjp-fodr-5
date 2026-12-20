"""
Prépare le modèle vierge du certificat à partir du modèle d'origine.

- Supprime VRAIMENT les textes provisoires («Prénoms_et_Noms», «Formation», la
  phrase et la date codées en dur) au lieu de les masquer sous un rectangle
  blanc : ils ne réapparaissent plus au copier-coller ni à la recherche.
- Efface le QR code fixe intégré à l'image de fond : chaque certificat
  recevra son propre QR code de vérification.

Usage (nécessite PyMuPDF : pip install pymupdf) :
    python scripts/preparer-modele.py "chemin/vers/templete de formation.pdf"
"""
import sys
from pathlib import Path

import pymupdf

DESTINATION = Path(__file__).resolve().parent.parent / "assets" / "modele" / "certificat-vierge.pdf"

# Zone des textes provisoires (nom + paragraphe), en points, origine en haut à gauche.
ZONE_TEXTE = pymupdf.Rect(60, 250, 790, 400)
# Zone du QR code fixe (mesurée : 309,5 ; 436,1 → 391,6 ; 518,1), avec une petite marge.
ZONE_QR = pymupdf.Rect(307, 434, 394, 521)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    source = Path(sys.argv[1])
    doc = pymupdf.open(source)
    page = doc[0]

    # 1. Texte : on retire le texte sans toucher aux images ni aux dessins.
    page.add_redact_annot(ZONE_TEXTE, fill=False)
    page.apply_redactions(
        images=pymupdf.PDF_REDACT_IMAGE_NONE,
        graphics=pymupdf.PDF_REDACT_LINE_ART_NONE,
        text=pymupdf.PDF_REDACT_TEXT_REMOVE,
    )

    # 2. QR code : on blanchit les pixels de l'image de fond dans cette zone.
    page.add_redact_annot(ZONE_QR, fill=(1, 1, 1))
    page.apply_redactions(
        images=pymupdf.PDF_REDACT_IMAGE_PIXELS,
        graphics=pymupdf.PDF_REDACT_LINE_ART_NONE,
        text=pymupdf.PDF_REDACT_TEXT_NONE,
    )

    # 3. L'effacement des pixels réencode l'image de fond sans perte (×3 en taille) :
    #    on la remet en JPEG pour garder des certificats légers.
    for info in page.get_images(full=True):
        xref, largeur = info[0], info[2]
        if largeur > 1000 and doc.xref_get_key(xref, "Filter")[1] != "/DCTDecode":
            pix = pymupdf.Pixmap(doc, xref)
            page.replace_image(xref, stream=pix.tobytes("jpeg", jpg_quality=90))

    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    doc.save(DESTINATION, garbage=4, deflate=True)
    doc.close()

    # Contrôle : plus aucun texte provisoire.
    verif = pymupdf.open(DESTINATION)
    texte = verif[0].get_text()
    verif.close()
    restes = [m for m in ("Prénoms_et_Noms", "Formation»", "FODR") if m in texte]
    if restes:
        sys.exit(f"Échec : texte provisoire encore présent : {restes}")
    print(f"Modèle vierge écrit : {DESTINATION}")


if __name__ == "__main__":
    main()
