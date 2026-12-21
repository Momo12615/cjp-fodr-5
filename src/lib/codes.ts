import { randomInt } from "node:crypto";

/** Alphabet sans caractères ambigus (pas de 0/O, 1/I/L) : le code se recopie sans erreur. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Code unique imprimé sous le QR code : CJP-26-7K3Q9X (année sur deux chiffres + 6 caractères). */
export function genererCode(annee: number): string {
  let suffixe = "";
  for (let i = 0; i < 6; i++) suffixe += ALPHABET[randomInt(ALPHABET.length)];
  return `CJP-${String(annee % 100).padStart(2, "0")}-${suffixe}`;
}
