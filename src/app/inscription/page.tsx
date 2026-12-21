import type { Metadata } from "next";

import { PageInscription } from "./PageInscription";

export const metadata: Metadata = {
  title: "Inscription aux formations",
  description: "Formulaire d'inscription aux formations du Club des Jeunes Programmeurs.",
};
export const instant = false;

export default function Inscription() {
  return <PageInscription />;
}
