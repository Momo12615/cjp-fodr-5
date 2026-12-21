import type { Metadata } from "next";
import { Handshake } from "lucide-react";

import { EnPreparation } from "@/components/admin/EnPreparation";

export const metadata: Metadata = { title: "Partenaires" };

export default function PagePartenaires() {
  return (
    <EnPreparation
      Icone={Handshake}
      titre="Partenaires"
      description="Les partenaires affichés sur l'accueil, gérés sans toucher aux fichiers."
      fonctions={[
        "Ajouter, modifier ou retirer un partenaire : nom, logo, lien",
        "Choisir l'ordre d'affichage",
        "Aperçu du bandeau tel qu'il apparaît sur l'accueil",
      ]}
    />
  );
}
