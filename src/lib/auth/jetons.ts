import { createHash, randomBytes } from "node:crypto";

/** Jeton aléatoire de 32 octets (43 caractères base64url) et son empreinte SHA-256, seule stockée en base. */
export function nouveauJeton(): { jeton: string; hash: string } {
  const jeton = randomBytes(32).toString("base64url");
  return { jeton, hash: empreinteJeton(jeton) };
}

export function empreinteJeton(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}
