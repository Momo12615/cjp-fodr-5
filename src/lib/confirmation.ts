/**
 * Confirmation renforcée des suppressions forcées : la personne retape le nom exact (candidat)
 * ou l'intitulé (formation). Majuscules et espaces en trop ne comptent pas ; les accents si.
 */
function normaliser(texte: string): string {
  return texte.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr-FR");
}

export function confirmationValide(saisie: string, attendu: string): boolean {
  const a = normaliser(attendu);
  return a.length > 0 && normaliser(saisie) === a;
}
