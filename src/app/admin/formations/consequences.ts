/** Ce qu'efface la suppression forcée d'une formation (liste et fenêtre de modification). */
export function consequencesSuppression(titre: string, inscrits: number, certificats: number): string[] {
  const s = (n: number) => (n > 1 ? "s" : "");
  return [
    `La formation « ${titre} » et ses ${inscrits} inscription${s(inscrits)} seront effacées (les candidats restent).`,
    certificats > 0
      ? `${certificats} certificat${s(certificats)} délivré${s(certificats)} (même révoqué${s(certificats)}) ser${certificats > 1 ? "ont" : "a"} effacé${s(certificats)} : leurs QR codes afficheront « Certificat introuvable ».`
      : "Aucun certificat n'a été délivré pour cette formation.",
    "Les liens d'inscription de la formation seront supprimés.",
  ];
}
