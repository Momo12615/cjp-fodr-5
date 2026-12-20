import { connection, type NextRequest } from "next/server";

import { apercuActive, LIMITES } from "@/lib/apercu";
import { formaterNom } from "@/lib/noms";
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

  const p = request.nextUrl.searchParams;
  const nom = formaterNom(p.get("nom") ?? "");
  const formation = (p.get("formation") ?? "").trim();
  const evenement = (p.get("evenement") ?? "").trim();
  const dateDebut = new Date(p.get("debut") ?? "");
  const dateFin = new Date(p.get("fin") || p.get("debut") || "");

  const erreurs: string[] = [];
  if (!nom) erreurs.push("Le nom est obligatoire.");
  if (nom.length > LIMITES.nom) erreurs.push(`Le nom dépasse ${LIMITES.nom} caractères.`);
  if (!formation) erreurs.push("La formation est obligatoire.");
  if (formation.length > LIMITES.formation) erreurs.push(`La formation dépasse ${LIMITES.formation} caractères.`);
  if (evenement.length > LIMITES.evenement) erreurs.push(`L’événement dépasse ${LIMITES.evenement} caractères.`);
  if (Number.isNaN(dateDebut.getTime()) || Number.isNaN(dateFin.getTime())) erreurs.push("Dates invalides.");
  else if (dateFin < dateDebut) erreurs.push("La date de fin précède la date de début.");
  if (erreurs.length) {
    return Response.json({ erreurs }, { status: 400 });
  }

  const code = "CJP-APERCU";
  const { pdf, rapport } = await genererCertificat({
    nom,
    formation,
    dateDebut,
    dateFin,
    evenement: evenement || null,
    code,
    urlVerification: new URL(`/verifier/${code}`, request.nextUrl.origin).toString(),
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
