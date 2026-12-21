import type { Metadata } from "next";

import { PageAffiche } from "../PageAffiche";

export const metadata: Metadata = {
  title: "Mon affiche « J'y serai ! »",
  description: "Créez votre affiche « J'y serai ! » pour le forum du Club des Jeunes Programmeurs et partagez-la en story.",
  robots: { index: false, follow: false },
};
export const instant = false;

export default async function AfficheParLien({ params }: PageProps<"/affiche/[code]">) {
  const { code } = await params;
  return <PageAffiche code={code} />;
}
