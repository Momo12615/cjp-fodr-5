/**
 * Numéros de téléphone : une seule forme en base (+224620000000) pour qu'un même
 * numéro écrit de plusieurs façons ne permette pas de s'inscrire deux fois.
 */

const INDICATIF_GUINEE = "224";

/**
 * « 620 00 00 00 », « +224 620-00-00-00 », « 00224620000000 » → « +224620000000 ».
 * Un numéro guinéen peut s'écrire sans indicatif (9 chiffres) ; les autres pays
 * doivent commencer par « + » ou « 00 ». Renvoie null si le numéro n'est pas valide.
 */
export function normaliserTelephone(saisie: string): string | null {
  const brut = saisie.trim();
  if (!brut || /[^\d\s().+-]/.test(brut)) return null;
  let chiffres = brut.replace(/\D/g, "");
  const international = brut.startsWith("+") || chiffres.startsWith("00");
  if (chiffres.startsWith("00")) chiffres = chiffres.slice(2);

  if (!international) {
    // Numéro guinéen sans indicatif : 9 chiffres (la Guinée n'a pas de 0 national ;
    // « 06… » serait ambigu avec un numéro français)
    if (/^[36]\d{8}$/.test(chiffres)) chiffres = INDICATIF_GUINEE + chiffres;
    else if (!(chiffres.startsWith(INDICATIF_GUINEE) && chiffres.length === 12)) return null;
  }

  if (chiffres.startsWith(INDICATIF_GUINEE)) {
    // Guinée : 9 chiffres après l'indicatif (mobiles en 6, fixes en 3)
    return /^224[36]\d{8}$/.test(chiffres) ? `+${chiffres}` : null;
  }
  return /^[1-9]\d{7,14}$/.test(chiffres) ? `+${chiffres}` : null;
}

/** « +224620000000 » → « +224 620 00 00 00 » (affichage). */
export function formaterTelephone(normalise: string | null | undefined): string {
  if (!normalise) return "";
  const m = /^\+224(\d{3})(\d{2})(\d{2})(\d{2})$/.exec(normalise);
  return m ? `+224 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : normalise;
}

/** Lien WhatsApp vers ce numéro. */
export function lienWhatsappNumero(normalise: string): string {
  return `https://wa.me/${normalise.replace(/\D/g, "")}`;
}
