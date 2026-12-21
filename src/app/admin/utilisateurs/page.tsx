import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { EnPreparation } from "@/components/admin/EnPreparation";

export const metadata: Metadata = { title: "Utilisateurs" };

export default function PageUtilisateurs() {
  return (
    <EnPreparation
      Icone={ShieldCheck}
      titre="Utilisateurs"
      description="Les comptes qui ont accès à l'administration, et ce qu'ils peuvent faire."
      fonctions={[
        "Liste des comptes, ajout d'un membre du bureau, désactivation",
        "Rôles : Admin (tout), Éditeur (formations, candidats, certificats), Scanner (Flasher uniquement)",
        "Dernière connexion et journal des actions de chaque compte",
      ]}
    />
  );
}
