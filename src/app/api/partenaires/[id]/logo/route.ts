import { connection } from "next/server";

import { prisma } from "@/lib/db";
import { lire } from "@/lib/stockage";

/** Petit cache mémoire des logos (le bucket est privé : chaque logo passe par ici). */
const cache = new Map<string, { octets: Uint8Array; type: string }>();
const CACHE_MAX = 60;

/**
 * GET /api/partenaires/[id]/logo?v=… : logo d'un partenaire, lu dans Backblaze B2.
 * L'adresse change à chaque modification (`v`) : le navigateur peut la garder longtemps.
 */
export async function GET(_: Request, ctx: RouteContext<"/api/partenaires/[id]/logo">) {
  await connection();
  const { id } = await ctx.params;
  const p = await prisma.partenaire.findUnique({ where: { id }, select: { logoCle: true, logoType: true } });
  if (!p) return new Response("Introuvable", { status: 404 });

  let fichier = cache.get(p.logoCle);
  if (!fichier) {
    const lu = await lire(p.logoCle).catch(() => null);
    if (!lu) return new Response("Logo indisponible", { status: 502, headers: { "Cache-Control": "no-store" } });
    fichier = { octets: lu.octets, type: p.logoType };
    cache.set(p.logoCle, fichier);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  }

  return new Response(Buffer.from(fichier.octets), {
    headers: {
      "Content-Type": fichier.type,
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      // Un SVG ouvert directement ne peut exécuter aucun code.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
    },
  });
}
