-- CreateEnum
CREATE TYPE "Sexe" AS ENUM ('M', 'F');

-- CreateEnum
CREATE TYPE "Licence" AS ENUM ('L1', 'L2', 'L3');

-- DropIndex
DROP INDEX "candidats_telephone_idx";

-- AlterTable
ALTER TABLE "candidats" ADD COLUMN     "departement" TEXT,
ADD COLUMN     "licence" "Licence",
ADD COLUMN     "sexe" "Sexe";

-- AlterTable
ALTER TABLE "inscriptions" ADD COLUMN     "lienId" TEXT;

-- CreateTable
CREATE TABLE "liens_inscription" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "formationId" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "expireLe" TIMESTAMP(3),
    "visites" INTEGER NOT NULL DEFAULT 0,
    "creeParId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "liens_inscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "liens_inscription_code_key" ON "liens_inscription"("code");

-- CreateIndex
CREATE UNIQUE INDEX "candidats_telephone_key" ON "candidats"("telephone");

-- AddForeignKey
ALTER TABLE "inscriptions" ADD CONSTRAINT "inscriptions_lienId_fkey" FOREIGN KEY ("lienId") REFERENCES "liens_inscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liens_inscription" ADD CONSTRAINT "liens_inscription_formationId_fkey" FOREIGN KEY ("formationId") REFERENCES "formations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liens_inscription" ADD CONSTRAINT "liens_inscription_creeParId_fkey" FOREIGN KEY ("creeParId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
