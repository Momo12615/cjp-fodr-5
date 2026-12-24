/**
 * Remplissage initial : les 19 formations de l'ancienne appli Flask (FODR-4, 15-16 mai 2026).
 * Relançable sans risque : une formation existante (même titre, FODR-4) n'est pas modifiée.
 *
 * Usage : npm run db:seed
 *
 * Intitulés corrigés par rapport à l'ancienne liste :
 *  - « Fondementaux » → « Fondamentaux »
 *  - « journalisme digital a l'avènement » → « à l'avènement »
 *  - « Découverte IA » → « Découverte de l’Intelligence Artificielle » (intitulé des certificats délivrés)
 *  - « Développement Backend Nodejs Et MongoDb » → « Développement Backend Node.js et MongoDB » (idem)
 */
import "dotenv/config";

import { creerSlug, versDate } from "../src/lib/formations";
import { prisma } from "../src/lib/db";

const FORMATIONS = [
  "Initiation à la Cybersécurité",
  "L’intégration de l’IA dans les pratiques pédagogiques",
  "Initiation au Cloud Computing et AWS essentials",
  "Automatisation intelligente des tâches avec n8n et les LLM : gagne du temps, multiplie ta productivité et libère ta créativité",
  "Marketing digital : Créer, communiquer et Vendre en ligne grâce à l’IA Générative",
  "Entrepreneuriat, Analyse de marché et Rédaction du Business Plan",
  "Entreprise Ressource Planning (ERP) odoo",
  "Adaptation des modèles d'IA aux contextes locaux (africains).",
  "Les fondamentaux pour un usage efficace et responsable de l'intelligence artificielle",
  "Sauvegarde et réplication de données sur le cloud",
  "Introduction et mise en œuvre de la Téléphonie IP en entreprise.",
  "Data Engineering : de la collecte des données à la prise de décision",
  "Découverte de l’Intelligence Artificielle",
  "Fondamentaux de l'Electronique Embarquée et Programmation Arduino",
  "L’insertion socio-professionnelle des jeunes et rédaction de cv professionnel",
  "Leadership et le développement personnel",
  "La réussite de la prise de parole en public et le journalisme digital à l'avènement du numérique.",
  "Les Fondements de la protection des données.",
  "Développement Backend Node.js et MongoDB",
];

async function main() {
  let crees = 0;
  for (const titre of FORMATIONS) {
    const existe = await prisma.formation.findFirst({ where: { titre, evenement: "FODR-4" }, select: { id: true } });
    if (existe) continue;
    await prisma.formation.create({
      data: {
        titre,
        slug: creerSlug(titre),
        dateDebut: versDate("2026-05-15"),
        dateFin: versDate("2026-05-16"),
        evenement: "FODR-4",
        lieu: "Université de Labé",
        inscriptionsOuvertes: false, // formations passées
      },
    });
    crees++;
  }
  console.log(`${crees} formation(s) créée(s), ${FORMATIONS.length - crees} déjà présente(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
