import type { Metadata } from "next";
import { Award } from "lucide-react";

import { EnPreparation } from "@/components/admin/EnPreparation";

export const metadata: Metadata = { title: "Certificats" };

export default function PageCertificats() {
  return (
    <EnPreparation
      Icone={Award}
      titre="Certificats"
      description="Les certificats délivrés, de l'historique importé aux nouvelles formations."
      fonctions={[
        "Recherche par nom ou par code, filtres par formation et par édition",
        "Voir et retélécharger le PDF, copier le lien de vérification",
        "Révoquer un certificat délivré par erreur (la vérification affiche « révoqué »)",
        "Compteurs de téléchargements et de vérifications par certificat",
      ]}
    />
  );
}
