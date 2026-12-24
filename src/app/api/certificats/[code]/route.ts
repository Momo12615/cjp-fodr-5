import { connection, type NextRequest } from "next/server";

import { nomDeFichier, produirePdf, trouverCertificat } from "@/lib/certificats";
import { prisma } from "@/lib/db";
import { adresseClient, autoriser } from "@/lib/limiteur";
import { origineSite } from "@/lib/origine";
import { lireCode } from "@/lib/recherche";
import { lireReglages } from "@/lib/reglages";

/** GET /api/certificats/CJP-26-XXXXXX : télécharge le certificat (régénéré à chaque fois). */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/certificats/[code]">) {
  await connection();

  const limite = autoriser(`telechargement:${adresseClient(request.headers)}`, 20, 60_000);
  if (!limite.ok) {
    return new Response(`Trop de téléchargements. Réessayez dans ${limite.reessayerDans} s.`, {
      status: 429,
      headers: { "Retry-After": String(limite.reessayerDans) },
    });
  }

  const reglages = await lireReglages();
  if (!reglages.telechargementsOuverts) {
    return new Response("Le téléchargement des certificats n'est pas encore ouvert. Réessayez plus tard.", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const code = lireCode((await ctx.params).code);
  const certificat = code ? await trouverCertificat(code) : null;
  if (!certificat || certificat.revoque) {
    return new Response("Certificat introuvable.", { status: 404 });
  }

  // Pas request.nextUrl.origin : derrière un proxy, c'est l'adresse interne (localhost), figée dans le QR code.
  const pdf = await produirePdf(certificat, await origineSite(), reglages.modeleCertificat);
  await prisma.certificat.update({ where: { code: certificat.code }, data: { telechargements: { increment: 1 } } });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": nomDeFichier(certificat.nomAffiche),
      "Cache-Control": "private, no-store",
    },
  });
}
