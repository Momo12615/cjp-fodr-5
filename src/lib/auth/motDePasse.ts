import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Hachage des mots de passe avec scrypt (intégré à Node, aucune dépendance native).
 * Format stocké : scrypt$N$r$p$sel$empreinte (sel et empreinte en base64url).
 * Les paramètres sont stockés avec l'empreinte : on peut les renforcer plus tard
 * sans invalider les mots de passe existants.
 */

const N = 2 ** 15;
const R = 8;
const P = 1;
const LONGUEUR = 64;

export { LONGUEUR_MIN_MOT_DE_PASSE } from "./regles";

function deriver(motDePasse: string, sel: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  const options: ScryptOptions = { N: n, r, p, maxmem: 128 * n * r * 2 };
  return new Promise((resolve, reject) => {
    scrypt(motDePasse.normalize("NFKC"), sel, LONGUEUR, options, (err, cle) => (err ? reject(err) : resolve(cle)));
  });
}

export async function hacherMotDePasse(motDePasse: string): Promise<string> {
  const sel = randomBytes(16);
  const cle = await deriver(motDePasse, sel, N, R, P);
  return ["scrypt", N, R, P, sel.toString("base64url"), cle.toString("base64url")].join("$");
}

export async function verifierMotDePasse(motDePasse: string, stocke: string): Promise<boolean> {
  const [algo, n, r, p, sel, empreinte] = stocke.split("$");
  if (algo !== "scrypt" || !sel || !empreinte) return false;
  const attendu = Buffer.from(empreinte, "base64url");
  const cle = await deriver(motDePasse, Buffer.from(sel, "base64url"), Number(n), Number(r), Number(p));
  return cle.length === attendu.length && timingSafeEqual(cle, attendu);
}

/** Empreinte factice : on vérifie quand même un mot de passe quand l'e-mail est inconnu,
 *  pour que le temps de réponse ne révèle pas quels comptes existent. */
let empreinteFactice: Promise<string> | null = null;
export function obtenirEmpreinteFactice(): Promise<string> {
  empreinteFactice ??= hacherMotDePasse(randomBytes(16).toString("hex"));
  return empreinteFactice;
}
