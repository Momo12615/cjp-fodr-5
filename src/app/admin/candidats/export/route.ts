import { obtenirAdmin } from "@/lib/auth/dal";
import { ligneCsv, nomComplet, whereCandidats } from "@/lib/candidats";
import { prisma } from "@/lib/db";

/** Export CSV des candidats (filtres de la liste respectés), pour Excel en français. */
export async function GET(requete: Request): Promise<Response> {
  const admin = await obtenirAdmin();
  if (!admin) return new Response("Non autorisé", { status: 401 });

  const url = new URL(requete.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const formation = (url.searchParams.get("formation") ?? "").trim();

  const candidats = await prisma.candidat.findMany({
    where: whereCandidats(q, formation),
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    select: {
      prenom: true,
      nom: true,
      email: true,
      telephone: true,
      createdAt: true,
      inscriptions: {
        orderBy: { createdAt: "asc" },
        select: {
          statut: true,
          formation: { select: { titre: true, evenement: true } },
          certificat: { select: { code: true, revoque: true } },
        },
      },
    },
  });

  const lignes = [
    ligneCsv(["Nom complet", "Prénom", "Nom", "E-mail", "Téléphone", "Formation", "Édition", "Statut", "Certificat", "Ajouté le"]),
  ];
  for (const c of candidats) {
    const base = [nomComplet(c.prenom, c.nom), c.prenom, c.nom, c.email, c.telephone];
    const ajoute = c.createdAt.toISOString().slice(0, 10);
    if (c.inscriptions.length === 0) lignes.push(ligneCsv([...base, "", "", "", "", ajoute]));
    for (const i of c.inscriptions) {
      const certificat = i.certificat ? `${i.certificat.code}${i.certificat.revoque ? " (révoqué)" : ""}` : "";
      lignes.push(ligneCsv([...base, i.formation.titre, i.formation.evenement, i.statut, certificat, ajoute]));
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
