import "server-only";

import { headers } from "next/headers";

/**
 * Adresse publique du site, pour les liens partagés : SITE_URL si elle est définie
 * (production), sinon l'hôte de la requête (développement, réseau local).
 */
export async function origineSite(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  const hote = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocole = h.get("x-forwarded-proto") ?? (hote.startsWith("localhost") || hote.startsWith("127.") ? "http" : "https");
  return `${protocole}://${hote}`;
}
