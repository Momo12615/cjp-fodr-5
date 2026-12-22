-- CreateEnum
CREATE TYPE "PoleComite" AS ENUM ('DIRECTION', 'ORGANISATION', 'FORMATIONS', 'RESSOURCES', 'AUTRE');

-- DropIndex
DROP INDEX "membres_comite_visible_ordre_idx";

-- AlterTable
ALTER TABLE "membres_comite" ADD COLUMN     "pole" "PoleComite" NOT NULL DEFAULT 'AUTRE',
ALTER COLUMN "photoCle" DROP NOT NULL,
ALTER COLUMN "photoFichierId" DROP NOT NULL,
ALTER COLUMN "photoType" DROP NOT NULL,
ALTER COLUMN "photoLargeur" DROP NOT NULL,
ALTER COLUMN "photoHauteur" DROP NOT NULL,
ALTER COLUMN "photoTaille" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "membres_comite_visible_pole_ordre_idx" ON "membres_comite"("visible", "pole", "ordre");
