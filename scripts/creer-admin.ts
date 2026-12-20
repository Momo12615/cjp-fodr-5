/**
 * Crée un compte administrateur (ou réinitialise son mot de passe s'il existe).
 * Le mot de passe est saisi sans s'afficher et n'apparaît jamais dans l'historique du terminal.
 *
 * Usage : npm run admin:creer
 */
import "dotenv/config";

import { createInterface } from "node:readline";

import { hacherMotDePasse, LONGUEUR_MIN_MOT_DE_PASSE } from "../src/lib/auth/motDePasse";
import { prisma } from "../src/lib/db";

function question(texte: string, masque = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (masque) {
      // N'affiche pas les caractères tapés
      const rlInterne = rl as unknown as { _writeToOutput: (s: string) => void };
      rlInterne._writeToOutput = (s: string) => {
        if (s.includes(texte)) process.stdout.write(texte);
      };
    }
    rl.question(texte, (reponse) => {
      rl.close();
      if (masque) process.stdout.write("\n");
      resolve(reponse.trim());
    });
  });
}

async function main() {
  console.log("— Création d’un administrateur CJP —\n");

  const email = (await question("E-mail : ")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-mail invalide.");

  const existant = await prisma.admin.findUnique({ where: { email } });
  const nom = existant ? existant.nom : await question("Nom affiché (ex. Aminata Diallo) : ");
  if (!nom) throw new Error("Le nom est obligatoire.");

  const motDePasse = await question(`Mot de passe (${LONGUEUR_MIN_MOT_DE_PASSE} caractères minimum) : `, true);
  if (motDePasse.length < LONGUEUR_MIN_MOT_DE_PASSE) {
    throw new Error(`Mot de passe trop court (${LONGUEUR_MIN_MOT_DE_PASSE} caractères minimum).`);
  }
  if ((await question("Confirmez le mot de passe : ", true)) !== motDePasse) {
    throw new Error("Les deux mots de passe ne correspondent pas.");
  }

  const hashMotDePasse = await hacherMotDePasse(motDePasse);

  if (existant) {
    await prisma.admin.update({ where: { email }, data: { hashMotDePasse, actif: true } });
    // Déconnecte les sessions ouvertes avec l'ancien mot de passe
    await prisma.session.deleteMany({ where: { adminId: existant.id } });
    console.log(`\nMot de passe réinitialisé pour ${email}.`);
  } else {
    // Le tout premier administrateur est super-administrateur
    const role = (await prisma.admin.count()) === 0 ? "SUPER_ADMIN" : "ADMIN";
    await prisma.admin.create({ data: { email, nom, hashMotDePasse, role } });
    console.log(`\nAdministrateur créé : ${email} (${role === "SUPER_ADMIN" ? "super-administrateur" : "administrateur"}).`);
  }
}

main()
  .catch((e) => {
    console.error(`\nErreur : ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
