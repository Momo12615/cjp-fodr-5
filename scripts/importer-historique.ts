/**
 * Importe les certificats déjà délivrés par l'ancienne appli (cache.json de
 * certificat_telecharger) : un candidat, une inscription « présent » et un
 * certificat par ligne. Les PDF seront régénérés par le nouveau moteur, avec un
 * code et un QR code vérifiables.
 *
 * Usage :
 *   npm run historique -- "/chemin/vers/cache.json" --essai   # simulation, rien n'est écrit
 *   npm run historique -- "/chemin/vers/cache.json"           # import réel
 *
 * Refuse de s'exécuter si des certificats historiques existent déjà.
 */
import "dotenv/config";

import { readFileSync } from "node:fs";

import { genererCode } from "../src/lib/codes";
import { prisma } from "../src/lib/db";
import { formaterNom } from "../src/lib/noms";
import { normaliserNom } from "../src/lib/recherche";

type LigneCache = { name: string; formation: string; path: string };

const DELIVRANCE = new Date("2026-05-16T12:00:00Z"); // dernier jour du FODR-4
const PAQUET = 500;

/** Clé de rapprochement des intitulés : sans accents, casse, espaces ni ponctuation.
 *  « Entreprise Ressource P lanning » et « Entreprise Ressource Planning » donnent la même clé. */
function cle(titre: string): string {
  return titre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function decouper<T>(liste: T[], taille: number): T[][] {
  const paquets: T[][] = [];
  for (let i = 0; i < liste.length; i += taille) paquets.push(liste.slice(i, i + taille));
  return paquets;
}

async function main() {
  const [chemin, ...options] = process.argv.slice(2);
  const essai = options.includes("--essai");
  if (!chemin) throw new Error('Indiquez le fichier : npm run historique -- "/chemin/cache.json" [--essai]');

  const lignes = JSON.parse(readFileSync(chemin, "utf8")) as LigneCache[];
  const formations = await prisma.formation.findMany({
    where: { evenement: "FODR-4" }, // un même titre peut exister dans une autre édition
    select: { id: true, titre: true, dateDebut: true, dateFin: true, evenement: true },
  });
  const parId = new Map(formations.map((f) => [f.id, f]));
  const parCle = new Map(formations.map((f) => [cle(f.titre), f]));

  const aImporter: { nom: string; formationId: string }[] = [];
  const inconnues = new Map<string, number>();
  const vus = new Set<string>();
  let doublons = 0;

  for (const l of lignes) {
    const formation = parCle.get(cle(l.formation));
    if (!formation) {
      inconnues.set(l.formation, (inconnues.get(l.formation) ?? 0) + 1);
      continue;
    }
    // « Nom (2).pdf » : suffixe ajouté par l'ancien générateur pour les homonymes
    const nom = formaterNom(l.name.replace(/\s*\(\d+\)\s*$/, ""));
    if (!nom) continue;
    const signature = `${normaliserNom(nom)}|${formation.id}`;
    if (vus.has(signature)) {
      doublons++;
      continue;
    }
    vus.add(signature);
    aImporter.push({ nom, formationId: formation.id });
  }

  const parFormation = new Map<string, number>();
  for (const a of aImporter) {
    const titre = formations.find((f) => f.id === a.formationId)!.titre;
    parFormation.set(titre, (parFormation.get(titre) ?? 0) + 1);
  }

  console.log(`Lignes lues            : ${lignes.length}`);
  console.log(`À importer             : ${aImporter.length}`);
  console.log(`Doublons ignorés       : ${doublons} (même nom, même formation)`);
  console.log(`Formation non reconnue : ${[...inconnues.values()].reduce((a, b) => a + b, 0)}`);
  for (const [f, n] of inconnues) console.log(`   - « ${f} » × ${n}`);
  console.log("\nPar formation :");
  for (const [f, n] of [...parFormation].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${f}`);

  if (essai) {
    console.log("\nSimulation (--essai) : rien n'a été écrit.");
    return;
  }

  const deja = await prisma.certificat.count({ where: { historique: true } });
  if (deja > 0) throw new Error(`${deja} certificats historiques existent déjà : import annulé.`);

  // Codes uniques
  const codes = new Set<string>();
  while (codes.size < aImporter.length) codes.add(genererCode(DELIVRANCE.getUTCFullYear()));
  const listeCodes = [...codes];

  let total = 0;
  for (const [i, paquet] of decouper(aImporter, PAQUET).entries()) {
    await prisma.$transaction(
      async (tx) => {
        const candidats = await tx.candidat.createManyAndReturn({
          data: paquet.map((a) => {
            const mots = a.nom.split(" ");
            return { prenom: mots.length > 1 ? mots.slice(0, -1).join(" ") : a.nom, nom: mots.length > 1 ? mots.at(-1)! : "" };
          }),
          select: { id: true },
        });
        const inscriptions = await tx.inscription.createManyAndReturn({
          data: paquet.map((a, j) => ({ candidatId: candidats[j].id, formationId: a.formationId, statut: "PRESENT" as const })),
          select: { id: true },
        });
        await tx.certificat.createMany({
          data: paquet.map((a, j) => {
            const { titre, dateDebut, dateFin, evenement } = parId.get(a.formationId)!;
            return {
              code: listeCodes[i * PAQUET + j],
              inscriptionId: inscriptions[j].id,
              nomAffiche: a.nom,
              nomNormalise: normaliserNom(a.nom),
              formationTitre: titre,
              dateDebut,
              dateFin,
              evenement,
              delivreLe: DELIVRANCE,
              historique: true,
            };
          }),
        });
      },
      { timeout: 120_000 },
    );
    total += paquet.length;
    console.log(`  … ${total}/${aImporter.length}`);
  }
  console.log(`\nImport terminé : ${total} certificats.`);
}

main()
  .catch((e) => {
    console.error(`\nErreur : ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
