import type { Metadata } from "next";

import { CadreAdmin } from "@/components/admin/CadreAdmin";
import { exigerAdmin } from "@/lib/auth/dal";

import { seDeconnecter } from "./actions";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration CJP" },
  robots: { index: false, follow: false },
};

// Pages propres à chaque administrateur : rendu à la demande, pas d'enveloppe statique.
export const instant = false;

export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  const admin = await exigerAdmin();
  return (
    <CadreAdmin admin={{ nom: admin.nom, email: admin.email, role: admin.role }} seDeconnecter={seDeconnecter}>
      {children}
    </CadreAdmin>
  );
}
