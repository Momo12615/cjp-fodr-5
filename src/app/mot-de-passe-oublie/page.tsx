import type { Metadata } from "next";

import { CadreCompte } from "@/components/auth/CadreCompte";

import { FormulaireDemande } from "./FormulaireDemande";

export const metadata: Metadata = { title: "Mot de passe oublié", robots: { index: false, follow: false } };

export default function PageMotDePasseOublie() {
  return (
    <CadreCompte titre="Mot de passe oublié">
      <FormulaireDemande />
    </CadreCompte>
  );
}
