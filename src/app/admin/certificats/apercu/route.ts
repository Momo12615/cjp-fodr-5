import { connection, type NextRequest } from "next/server";

import { lireDemandeApercu } from "@/lib/apercu";
import { obtenirAdmin } from "@/lib/auth/dal";
import { formaterNom } from "@/lib/noms";
import { origineSite } from "@/lib/origine";
import { genererCertificat } from "@/lib/pdf/genererCertificat";
import { estModele, modelePour } from "@/lib/pdf/modeles";
import { lireReglagesDirect } from "@/lib/reglages";

/**
 * GET /admin/certificats/apercu?modele=…&nom=…&formation=…&debut=…&fin=…&evenement=…
 * Aperçu d'un modèle pour l'administration. Marqué « APERÇU » en filigrane et doté d'un
 * code qui n'existe pas : il ne peut pas servir de faux certificat.
 */
export async function GET(request: NextRequest) {
  await connection();
  if (!(await obtenirAdmin())) return new Response("Non autorisé", { status: 401 });

  const p = request.nextUrl.searchParams;
  const lu = lireDemandeApercu(p, formaterNom);
  if (!lu.ok) {
    return new Response(lu.erreurs.join("\n"), { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const demande = p.get("modele") ?? "";
  const choisi = estModele(demande) ? demande : (await lireReglagesDirect()).modeleCertificat;
  // Même règle qu'au téléchargement : un modèle d'édition ne s'applique qu'à son édition.
  const modele = modelePour(choisi, lu.demande.evenement);

  const code = "CJP-APERCU";
  const { pdf } = await genererCertificat({
    ...lu.demande,
    code,
    urlVerification: new URL(`/verifier/${code}`, await origineSite()).toString(),
    modele,
    filigrane: "APERÇU",
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="apercu-${modele}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
