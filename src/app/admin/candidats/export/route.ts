import { obtenirAdmin } from "@/lib/auth/dal";
import { ligneCsv, nomComplet, SEXES, whereCandidats } from "@/lib/candidats";
import { prisma } from "@/lib/db";
import { formaterTelephone } from "@/lib/telephone";

/** Export CSV des candidats (filtres de la liste respectés), pour Excel en français. */
export async function GET(requete: Request): Promise<Response> {
  const admin = await obtenirAdmin();
  if (!admin) return new Response("Non autorisé", { status: 401 });

  const url = new URL(requete.url);
  const lire = (cle: string) => (url.searchParams.get(cle) ?? "").trim();
  const filtres = {
    q: lire("q").slice(0, 100),
    formation: lire("formation"),
    sexe: lire("sexe"),
    licence: lire("licence"),
    departement: lire("departement"),
  };

  const candidats = await prisma.candidat.findMany({
    where: whereCandidats(filtres),
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    select: {
      prenom: true,
      nom: true,
      sexe: true,
      email: true,
      telephone: true,
      licence: true,
      departement: true,
      createdAt: true,
      inscriptions: {
        orderBy: { createdAt: "asc" },
        select: {
          statut: true,
          lien: { select: { libelle: true } },
          formation: { select: { titre: true, evenement: true } },
          certificat: { select: { code: true, revoque: true } },
        },
      },
    },
  });

  const lignes = [
    ligneCsv([
      "Nom complet",
      "Nom",
      "Prénom",
      "Sexe",
      "Téléphone",
      "E-mail",
      "Licence",
      "Département",
      "Formation",
      "Édition",
      "Statut",
      "Provenance",
      "Certificat",
      "Ajouté le",
    ]),
  ];
  for (const c of candidats) {
    const base = [
      nomComplet(c.prenom, c.nom),
      c.nom,
      c.prenom,
      c.sexe ? SEXES[c.sexe] : "",
      formaterTelephone(c.telephone),
      c.email,
      c.licence,
      c.departement,
    ];
    const ajoute = c.createdAt.toISOString().slice(0, 10);
    if (c.inscriptions.length === 0) lignes.push(ligneCsv([...base, "", "", "", "", "", ajoute]));
    for (const i of c.inscriptions) {
      const certificat = i.certificat ? `${i.certificat.code}${i.certificat.revoque ? " (révoqué)" : ""}` : "";
      const provenance = i.lien?.libelle ?? "";
      lignes.push(ligneCsv([...base, i.formation.titre, i.formation.evenement, i.statut, provenance, certificat, ajoute]));
    }
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + lignes.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="candidats-cjp-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
