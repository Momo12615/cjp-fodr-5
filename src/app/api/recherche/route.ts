import { connection, type NextRequest } from "next/server";

import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { adresseClient, autoriser } from "@/lib/limiteur";
import { analyserRequete, RESULTATS_MAX } from "@/lib/recherche";
import { lireReglages } from "@/lib/reglages";

export type ResultatRecherche = {
  code: string;
  nom: string;
  formation: string;
  periode: string;
  evenement: string | null;
};

/**
 * GET /api/recherche?q=mamadou diallo
 * Renvoie au plus RESULTATS_MAX certificats dont le nom contient tous les mots saisis,
 * le certificat correspondant à un code exact (CJP-26-XXXXXX),
 * ou les certificats du candidat dont le numéro de téléphone complet correspond exactement.
 */
export async function GET(request: NextRequest) {
  await connection();

  const limite = autoriser(`recherche:${adresseClient(request.headers)}`, 30, 60_000);
  if (!limite.ok) {
    return Response.json(
      { erreur: `Trop de recherches. Réessayez dans ${limite.reessayerDans} s.` },
      { status: 429, headers: { "Retry-After": String(limite.reessayerDans) } },
    );
  }

  const requete = analyserRequete(request.nextUrl.searchParams.get("q") ?? "");
  if (requete.type === "trop-court") {
    return Response.json({ resultats: [], total: 0, tropCourt: true });
  }
  if (requete.type === "telephone-invalide") {
    return Response.json({ resultats: [], telephoneInvalide: true });
  }
  if (requete.type === "telephone") {
    // Plus strict que la recherche par nom : on ne doit pas pouvoir essayer des numéros en série.
    const limiteTel = autoriser(`recherche-tel:${adresseClient(request.headers)}`, 10, 60_000);
    if (!limiteTel.ok) {
      return Response.json(
        { erreur: `Trop de recherches par numéro. Réessayez dans ${limiteTel.reessayerDans} s.` },
        { status: 429, headers: { "Retry-After": String(limiteTel.reessayerDans) } },
      );
    }
  }

  const [trouves, reglages] = await Promise.all([
    prisma.certificat.findMany({
    where: {
      revoque: false,
      ...(requete.type === "code"
        ? { code: requete.code }
        : requete.type === "telephone"
          ? { inscription: { candidat: { telephone: requete.telephone } } }
          : { AND: requete.mots.map((mot) => ({ nomNormalise: { contains: mot } })) }),
    },
    orderBy: [{ nomAffiche: "asc" }],
    take: RESULTATS_MAX + 1, // +1 : savoir s'il y en a davantage, sans les compter tous
    select: {
      code: true,
      nomAffiche: true,
      inscription: { select: { formation: { select: { titre: true, dateDebut: true, dateFin: true, evenement: true } } } },
    },
    }),
    lireReglages(),
  ]);

  const resultats: ResultatRecherche[] = trouves.slice(0, RESULTATS_MAX).map((c) => ({
    code: c.code,
    nom: c.nomAffiche,
    formation: c.inscription.formation.titre,
    periode: formaterPeriode(c.inscription.formation.dateDebut, c.inscription.formation.dateFin),
    evenement: c.inscription.formation.evenement,
  }));

  return Response.json(
    { resultats, plus: trouves.length > RESULTATS_MAX, telechargement: reglages.telechargementsOuverts },
    { headers: { "Cache-Control": "no-store" } },
  );
}
