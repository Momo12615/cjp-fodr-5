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

/**
 * Adresse du site pour les liens demandés sans être connecté (« mot de passe oublié »). Jamais lue
 * dans la requête en production : un en-tête Host falsifié enverrait le lien secret vers un autre site.
 */
export async function origineSure(): Promise<string | null> {
  if (process.env.SITE_URL || process.env.NODE_ENV !== "production") return origineSite();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : null;
}
