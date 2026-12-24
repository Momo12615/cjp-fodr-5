-- Une formation peut être reprise sous le même titre, à une autre date
-- DropIndex
DROP INDEX "formations_titre_key";

-- CreateIndex
CREATE UNIQUE INDEX "formations_titre_dateDebut_key" ON "formations"("titre", "dateDebut");

-- Certificats : la formation est figée à la délivrance.
-- Colonnes d'abord facultatives, remplies depuis la formation actuelle, puis obligatoires.
-- AlterTable
ALTER TABLE "certificats" ADD COLUMN     "dateDebut" DATE,
ADD COLUMN     "dateFin" DATE,
ADD COLUMN     "evenement" TEXT,
ADD COLUMN     "formationTitre" TEXT;

UPDATE "certificats" AS c
SET "formationTitre" = f."titre",
    "dateDebut" = f."dateDebut",
    "dateFin" = f."dateFin",
    "evenement" = f."evenement"
FROM "inscriptions" AS i
JOIN "formations" AS f ON f."id" = i."formationId"
WHERE i."id" = c."inscriptionId";

ALTER TABLE "certificats" ALTER COLUMN "formationTitre" SET NOT NULL,
ALTER COLUMN "dateDebut" SET NOT NULL,
ALTER COLUMN "dateFin" SET NOT NULL;
