import type { Metadata } from "next";

import { PageAffiche } from "./PageAffiche";

export const metadata: Metadata = {
  title: "Mon affiche « J'y serai ! »",
  description: "Créez votre affiche « J'y serai ! » pour le forum du Club des Jeunes Programmeurs et partagez-la en story.",
};
export const instant = false;

export default function Affiche() {
  return <PageAffiche />;
}
