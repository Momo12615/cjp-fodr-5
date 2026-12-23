import { connection } from "next/server";

import { prisma } from "@/lib/db";
import { lire } from "@/lib/stockage";

/** Petit cache mémoire des photos (le bucket est privé : chaque photo passe par ici). */
const cache = new Map<string, { octets: Uint8Array; type: string }>();
const CACHE_MAX = 40;

/**
 * GET /api/cofondateurs/[id]/photo?v=… : photo d'un co-fondateur, lue dans Backblaze B2.
 * L'adresse change à chaque modification (`v`) : le navigateur peut la garder longtemps.
 */
export async function GET(_: Request, ctx: RouteContext<"/api/cofondateurs/[id]/photo">) {
  await connection();
  const { id } = await ctx.params;
  const p = await prisma.coFondateur.findUnique({ where: { id }, select: { photoCle: true, photoType: true } });
  // Co-fondateur inconnu, ou sans photo (initiales à la place) : rien à servir.
  if (!p?.photoCle || !p.photoType) return new Response("Introuvable", { status: 404 });
  const { photoCle: cle, photoType: type } = p;

  let fichier = cache.get(cle);
  if (!fichier) {
    const lu = await lire(cle).catch(() => null);
    if (!lu) return new Response("Photo indisponible", { status: 502, headers: { "Cache-Control": "no-store" } });
    fichier = { octets: lu.octets, type };
    cache.set(cle, fichier);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  }

  return new Response(Buffer.from(fichier.octets), {
    headers: {
      "Content-Type": fichier.type,
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
