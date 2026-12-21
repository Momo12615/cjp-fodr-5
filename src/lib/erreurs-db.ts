/** Connexion coupée (Neon en veille, réseau) : la requête n'a pas abouti. */
export function estErreurConnexion(e: unknown): boolean {
  const morceaux: string[] = [];
  for (let x: unknown = e, i = 0; x && i < 4; i++) {
    const o = x as { message?: unknown; code?: unknown; cause?: unknown };
    morceaux.push(String(o.message ?? ""), String(o.code ?? ""));
    x = o.cause;
  }
  return /connection terminated|connection timeout|timeout exceeded when trying to connect|ECONNRESET|ETIMEDOUT|EPIPE|P1001|P1017|Can't reach database/i.test(
    morceaux.join(" "),
  );
}
