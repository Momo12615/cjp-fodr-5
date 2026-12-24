import { connection, type NextRequest } from "next/server";

import { apercuActive, lireDemandeApercu } from "@/lib/apercu";
import { formaterNom } from "@/lib/noms";
import { origineSite } from "@/lib/origine";
import { genererCertificat } from "@/lib/pdf/genererCertificat";

/**
 * GET /api/apercu?nom=…&formation=…&debut=AAAA-MM-JJ&fin=AAAA-MM-JJ&evenement=…
 * Renvoie le PDF à afficher dans le navigateur. Développement uniquement.
 */
export async function GET(request: NextRequest) {
  // Sans cet appel, Cache Components fige au build la réponse 404 de production :
  // le contrôle ci-dessous doit être fait à chaque requête.
  await connection();
  if (!apercuActive()) {
    return new Response("Introuvable", { status: 404 });
  }

  const lu = lireDemandeApercu(request.nextUrl.searchParams, formaterNom);
  if (!lu.ok) {
    return Response.json({ erreurs: lu.erreurs }, { status: 400 });
  }

  const code = "CJP-APERCU";
  const { pdf, rapport } = await genererCertificat({
    ...lu.demande,
    code,
    urlVerification: new URL(`/verifier/${code}`, await origineSite()).toString(),
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="apercu.pdf"`,
      "Cache-Control": "no-store",
      // Rapport de mise en page, lu par la page d'aperçu
      "X-Mise-En-Page": JSON.stringify(rapport),
    },
  });
}
