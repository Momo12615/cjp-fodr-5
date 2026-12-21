import type { Metadata } from "next";
import { ScanLine } from "lucide-react";

import { EnPreparation } from "@/components/admin/EnPreparation";

export const metadata: Metadata = { title: "Flasher" };

export default function PageFlasher() {
  return (
    <EnPreparation
      Icone={ScanLine}
      titre="Flasher"
      description="Vérifier un certificat en scannant son QR code, par exemple le jour de l'événement."
      fonctions={[
        "Scan du QR code avec la caméra du téléphone ou de l'ordinateur",
        "Résultat immédiat : valide, révoqué ou introuvable, avec le nom, la formation et la date",
        "Saisie manuelle du code si la caméra n'est pas disponible",
      ]}
    />
  );
}
