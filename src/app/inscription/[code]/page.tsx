import type { Metadata } from "next";

import { PageInscription } from "../PageInscription";

export const metadata: Metadata = {
  title: "Inscription aux formations",
  description: "Formulaire d'inscription aux formations du Club des Jeunes Programmeurs.",
  robots: { index: false, follow: false },
};
export const instant = false;

export default async function InscriptionParLien({ params }: PageProps<"/inscription/[code]">) {
  const { code } = await params;
  return <PageInscription code={code} />;
}
