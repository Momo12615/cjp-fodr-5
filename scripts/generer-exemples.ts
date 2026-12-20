/**
 * Génère des certificats d'exemple (dont les cas limites) dans `exemples/`.
 * Usage : npm run exemples
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { formaterNom } from "../src/lib/noms";
import { genererCertificat } from "../src/lib/pdf/genererCertificat";

const DOSSIER = path.join(process.cwd(), "exemples");
const MAI_15 = new Date("2026-05-15");
const MAI_16 = new Date("2026-05-16");

const CAS = [
  { fichier: "01-court", nom: "Baba Traoré", formation: "Découverte de l’Intelligence Artificielle" },
  { fichier: "02-ancien-cas-coupe", nom: "Elhadj Mamadou Alpha Oumar Diallo Barry", formation: "Initiation à la Cybersécurité" },
  {
    fichier: "03-formation-longue",
    nom: "Mamadou Chérif Diallo",
    formation:
      "Automatisation intelligente des tâches avec n8n et les LLM : gagne du temps, multiplie ta productivité et libère ta créativité",
  },
  {
    fichier: "04-tout-long",
    nom: "Elhadj Mamadou Saliou Alpha Oumar Ibrahima Diallo Barry Soumah",
    formation:
      "Automatisation intelligente des tâches avec n8n et les LLM : gagne du temps, multiplie ta productivité et libère ta créativité",
  },
  { fichier: "05-accents-apostrophes", nom: "n'famoussa CAMARA", formation: "Introduction et mise en œuvre de la Téléphonie IP en entreprise" },
  { fichier: "06-chiffre-parasite", nom: "Elhadj Ibrahima 1 Bah", formation: "Entreprise Ressource Planning (ERP) Odoo" },
];

async function main() {
  await mkdir(DOSSIER, { recursive: true });
  for (const c of CAS) {
    const nom = formaterNom(c.nom);
    const code = `CJP-26-${c.fichier.slice(0, 2)}TEST`;
    const { pdf, rapport } = await genererCertificat({
      nom,
      formation: c.formation,
      dateDebut: MAI_15,
      dateFin: MAI_16,
      evenement: "FODR-4",
      code,
      urlVerification: `https://exemple.cjp/verifier/${code}`,
      delivreLe: new Date("2026-05-16T12:00:00Z"),
    });
    await writeFile(path.join(DOSSIER, `${c.fichier}.pdf`), pdf);
    const alerte = rapport.deborde ? "  ⚠ DÉBORDE" : "";
    console.log(
      `${c.fichier.padEnd(24)} nom ${rapport.tailleNom} pt × ${rapport.lignesNom} ligne(s), ` +
        `texte ${rapport.tailleTexte} pt × ${rapport.lignesTexte} ligne(s), ${Math.round(pdf.length / 1024)} Ko${alerte}  « ${nom} »`,
    );
  }
  console.log(`\nExemples écrits dans ${DOSSIER}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
